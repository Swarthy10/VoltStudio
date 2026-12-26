"use strict";
(() => {
  const mode=$("assistantMode"),log=$("assistantLog"),preview=$("assistantPreview");
  let proposal="",sourceAtProposal="",previous="",applied="",busy=false,configured=false;
  function message(text){log.textContent=text;}
  function check(code){
    try{
      const io={mode(){},write(){},pwm(){},read(){return 1;},analog(){return 512;},
        pulseIn(){return 580;},print(){},time(){return 0;}};
      const iter=new Sketch(code,io).execute();
      for(let i=0;i<400;i++)if(iter.next().done)break;
      return "";
    }catch(e){return e.message;}
  }
  function local(question,code){
    const q=question.toLocaleLowerCase("tr-TR"),err=check(code);
    if(/hata|kontrol|fix/.test(q)){
      return {reply:err?"Yorumlayıcı şu sorunu bildirdi: "+err+". İlgili satırı ve pin bağlantılarını kontrol et.":
        "İlk çalıştırma adımlarında yorumlayıcı hatası görülmedi. Bu kontrol devre davranışını ve tüm olası yolları doğrulamaz.",code:""};
    }
    const changes={};
    for(const [name,pattern] of Object.entries({kp:/\bkp\s*(?:=|değerini|degeri)?\s*(\d+)/i,kd:/\bkd\s*(?:=|değerini|degeri)?\s*(\d+)/i})){
      const m=question.match(pattern);if(m)changes[name]=Math.min(255,Number(m[1]));
    }
    const speed=question.match(/(?:hız|hiz|speed)\s*(?:=|değerini|degeri)?\s*(\d+)/i);
    if(speed)for(const n of ["baseSpeed","attackSpeed"])if(new RegExp("\\b"+n+"\\s*=").test(code))changes[n]=Math.min(255,Number(speed[1]));
    if(/yavaş|yavas/.test(q))Object.assign(changes,{baseSpeed:115,attackSpeed:145});
    if(/hızlandır|hizlandir/.test(q))Object.assign(changes,{baseSpeed:170,attackSpeed:210});
    if(/iyileştir|iyilestir|optimiz/.test(q)&&!Object.keys(changes).length){
      Object.assign(changes,{baseSpeed:130,kp:48,kd:24,attackSpeed:170,escapeMs:600});
    }
    let next=code,appliedNames=[];
    for(const [name,value] of Object.entries(changes)){
      const re=new RegExp("(\\b(?:int|long)\\s+"+name+"\\s*=\\s*)\\d+");
      if(re.test(next)){next=next.replace(re,(_,prefix)=>prefix+value);appliedNames.push(name+" = "+value);}
    }
    if(appliedNames.length)return {reply:"Yerel ayar önerisi · "+appliedNames.join(", ")+". Kodun tamamını uygulamadan önce inceleyebilirsin.",code:next};
    if(/açıkla|acikla|ne yap|explain/.test(q)){
      const profile=window.getRobotContext?.().profile||"devre";
      const descriptions={line:"Üç çizgi sensörü okunur. PD düzeltmesi motor hızlarını ayarlar. Çizgi kaybolursa son yönde aranır.",
        sumo:"Robot sınırı algıladığında geri çekilip döner. Mesafe sensörü hedef gördüğünde ilerler.",
        distance:"HC-SR04 mesafesi ölçülür. Duvar yaklaşınca robot belirli süre döner.",
        bumper:"Temas sensörü basılınca robot belirli süre döner.",
        square:"İki motorun yön ve PWM değerleri zamana göre değiştirilerek kareye yakın bir rota çizilir."};
      return {reply:(descriptions[profile]||"setup() bir kez, loop() sürekli çalışır.")+
        " Kodda "+(code.match(/analogWrite\s*\(/g)||[]).length+" PWM yazma çağrısı var.",code:""};
    }
    return {reply:"Yerel yardımcı sınırlı ayarları tanır. Örneğin “kodu açıkla”, “hata bul”, “iyileştirme öner”, “kp 45” veya “hız 120” yaz. Serbest sorular için OpenAI modunu kullanabilirsin.",code:""};
  }
  function show(result,source){
    message(result.reply||"Yanıt boş.");
    proposal=result.code||"";sourceAtProposal=source;
    preview.hidden=!proposal;
    $("assistantCode").textContent=proposal;
    const err=proposal?check(proposal):"";
    $("applySuggestion").disabled=!!err;
    if(err)message(log.textContent+"\nÖneri simülatör kontrolünden geçmedi: "+err);
    $("undoSuggestion").disabled=!previous;
  }
  async function ask(question){
    if(busy||!question.trim())return;
    const code=$("code").value;
    busy=true;$("askSend").disabled=true;preview.hidden=true;proposal="";
    message("Öneri hazırlanıyor…");
    try{
      let result;
      if(mode.value==="ai"&&configured){
        const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({question,code,context:window.getRobotContext?.()||{}})});
        result=await response.json();
        if(!response.ok)throw Error(result.error||"İstek başarısız.");
      }else result=local(question,code);
      show(result,code);
    }catch(e){message("Yardımcı yanıt veremedi: "+e.message);}
    finally{busy=false;$("askSend").disabled=false;}
  }
  $("assistantForm").onsubmit=e=>{e.preventDefault();ask($("assistantQuestion").value);};
  $("askExplain").onclick=()=>ask("Kodu açıkla");
  $("askImprove").onclick=()=>ask("İyileştirme öner");
  $("askFix").onclick=()=>ask("Hata bul");
  $("applySuggestion").onclick=()=>{
    if(!proposal||check(proposal))return;
    if($("code").value!==sourceAtProposal){message("Kod değişti. Güncel kod için yeniden öneri iste.");return;}
    previous=$("code").value;applied=proposal;reset();$("code").value=proposal;lines();
    preview.hidden=true;proposal="";$("undoSuggestion").disabled=false;
    message("Öneri koda uygulandı. Çalıştırarak test edebilirsin.");
  };
  $("undoSuggestion").onclick=()=>{
    if(!previous)return;
    if($("code").value!==applied){message("Kod son uygulamadan sonra değişti. Mevcut düzenlemeleri korumak için geri alma yapılmadı.");return;}
    reset();$("code").value=previous;lines();previous="";applied="";$("undoSuggestion").disabled=true;
    message("Önceki kod geri yüklendi.");
  };
  $("undoSuggestion").disabled=true;
  mode.onchange=()=>{
    $("assistantStatus").textContent=mode.value==="ai"?"OpenAI":"Yerel yardımcı";
    $("assistantNote").textContent=mode.value==="ai"?"Sorduğunda mevcut kod ve devre özeti OpenAI API’ye gönderilir.":
      "Yerel öneriler çevrimdışı çalışır. OpenAI modu için yerel sunucu ve API anahtarı gerekir.";
  };
  if(location.protocol==="http:"||location.protocol==="https:"){
    fetch("/api/assistant/status").then(r=>r.ok?r.json():null).then(s=>{
      configured=!!s?.configured;
      if(configured){mode.querySelector('[value="ai"]').disabled=false;$("assistantStatus").textContent="OpenAI hazır";}
    }).catch(()=>{});
  }
})();
