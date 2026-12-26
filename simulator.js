"use strict";
// A small interpreter for common Arduino sketches. No JavaScript evaluation.
class Sketch {
  constructor(source, io) {
    this.io=io; this.vars={}; this.functions={};
    this.tokens=[]; this.pos=0;
    const clean=source.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g," ")).replace(/\/\/[^\n]*/g,"").replace(/^\s*#.*$/gm,"");
    const re=/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\d+(?:\.\d+)?|[A-Za-z_]\w*|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|[{}();,.+\-*\/%<>=!]/g;
    let m; while((m=re.exec(clean))) this.tokens.push(m[0]);
    while(this.peek()) {
      if(this.isType(this.peek())) {
        const type=this.take(), name=this.take();
        if(this.peek()==="(") {
          this.take(); while(this.peek() && this.peek()!==")") this.take(); this.expect(")");
          this.functions[name]=this.block();
        } else {const expr=this.accept("=")?this.expr():["lit",0]; this.expect(";"); this.vars[name]=this.eval(expr);}
      } else throw Error("Beklenmeyen ifade: "+this.peek());
    }
    if(!this.functions.setup || !this.functions.loop) throw Error("setup() ve loop() gerekli.");
  }
  isType(t){return ["void","int","long","unsigned","float","double","bool","boolean","byte","char","const","uint8_t","uint16_t"].includes(t);}
  peek(){return this.tokens[this.pos];} take(){if(!this.peek())throw Error("Beklenmeyen kod sonu");return this.tokens[this.pos++];}
  accept(t){if(this.peek()===t){this.pos++;return true;}return false;}
  expect(t){if(!this.accept(t))throw Error("Beklenen: "+t+" · Bulunan: "+(this.peek()||"kod sonu"));}
  block(){this.expect("{");const a=[];while(this.peek() && this.peek()!=="}")a.push(this.stmt());this.expect("}");return ["block",a];}
  stmt(){
    if(this.peek()==="{")return this.block();
    if(this.accept("if")){this.expect("(");const c=this.expr();this.expect(")");const a=this.stmt();return ["if",c,a,this.accept("else")?this.stmt():null];}
    if(this.accept("while")){this.expect("(");const c=this.expr();this.expect(")");return ["while",c,this.stmt()];}
    if(this.accept("for")){this.expect("(");const a=this.stmt();const c=this.peek()===";"?["lit",1]:this.expr();this.expect(";");const b=this.peek()===")"?null:this.simple();this.expect(")");return ["for",a,c,b,this.stmt()];}
    const s=this.simple();this.expect(";");return s;
  }
  simple(){
    if(this.isType(this.peek())){while(this.isType(this.peek()))this.take();const n=this.take();return ["set",n,"=",this.accept("=")?this.expr():["lit",0]];}
    if(this.peek()===";")return ["noop"];
    const n=this.peek(), next=this.tokens[this.pos+1];
    if(["=","+=","-=","*=","/=","++","--"].includes(next)){
      this.take();this.take();return ["set",n,next,["++","--"].includes(next)?["lit",1]:this.expr()];
    }
    return ["expr",this.expr()];
  }
  expr(min=0){
    let t=this.take(), a;
    if(t==="("){a=this.expr();this.expect(")");}
    else if(t==="!"||t==="-")a=["un",t,this.expr(7)];
    else if(/^\d/.test(t))a=["lit",Number(t)];
    else if(t[0]==='"'||t[0]==="'")a=["lit",t.slice(1,-1).replace(/\\n/g,"\n").replace(/\\"/g,'"')];
    else {
      while(this.accept("."))t+="."+this.take();
      if(this.accept("(")){const args=[];if(this.peek()!==")"){do{args.push(this.expr());}while(this.accept(","));}this.expect(")");a=["call",t,args];}
      else a=["var",t];
    }
    const prec={"||":1,"&&":2,"==":3,"!=":3,"<":4,">":4,"<=":4,">=":4,"+":5,"-":5,"*":6,"/":6,"%":6};
    while((prec[this.peek()]||0)>min){const op=this.take();a=["bin",op,a,this.expr(prec[op])];}
    return a;
  }
  eval(a){
    if(a[0]==="lit")return a[1];
    if(a[0]==="var"){const constants={HIGH:1,LOW:0,OUTPUT:1,INPUT:0,INPUT_PULLUP:2,LED_BUILTIN:13,A0:14,A1:15,A2:16,A3:17,A4:18,A5:19,A6:20,A7:21,true:1,false:0};if(a[1] in this.vars)return this.vars[a[1]];if(a[1] in constants)return constants[a[1]];throw Error("Bilinmeyen değişken: "+a[1]);}
    if(a[0]==="un")return a[1]==="!"?Number(!this.eval(a[2])):-this.eval(a[2]);
    if(a[0]==="bin"){const l=this.eval(a[2]);if(a[1]==="&&"&&!l)return 0;if(a[1]==="||"&&l)return 1;const r=this.eval(a[3]);switch(a[1]){case "+":return l+r;case "-":return l-r;case "*":return l*r;case "/":return l/r;case "%":return l%r;case "==":return +(l===r);case "!=":return +(l!==r);case "<":return +(l<r);case ">":return +(l>r);case "<=":return +(l<=r);case ">=":return +(l>=r);case "&&":return +!!r;case "||":return +!!r;}}
    if(a[0]==="call"){const args=a[2].map(x=>this.eval(x));switch(a[1]){
      case "pinMode":this.io.mode(args[0],args[1]);return 0;
      case "digitalWrite":this.io.write(args[0],args[1]);return 0;
      case "digitalRead":return this.io.read(args[0]);
      case "analogRead":return this.io.analog(args[0]);
      case "pulseIn":return this.io.pulseIn(args[0],args[2]??1000000);
      case "delayMicroseconds":return 0;
      case "analogWrite":this.io.pwm(args[0],args[1]);return 0;
      case "Serial.begin":return 0;
      case "Serial.print":this.io.print(String(args[0]??""),false);return 0;
      case "Serial.println":this.io.print(String(args[0]??""),true);return 0;
      case "millis":return Math.floor(this.io.time());
      case "map":return Math.trunc((args[0]-args[1])*(args[4]-args[3])/(args[2]-args[1])+args[3]);
      case "constrain":return Math.max(args[1],Math.min(args[2],args[0]));
      default:throw Error("Desteklenmeyen fonksiyon: "+a[1]);
    }}
    throw Error("Geçersiz ifade");
  }
  *run(a){
    if(!a)return;
    if(a[0]==="block"){for(const s of a[1])yield* this.run(s);return;}
    if(a[0]==="if"){yield;yield* this.run(this.eval(a[1])?a[2]:a[3]);return;}
    if(a[0]==="while"){while(this.eval(a[1])){yield;yield* this.run(a[2]);}return;}
    if(a[0]==="for"){yield* this.run(a[1]);while(this.eval(a[2])){yield;yield* this.run(a[4]);yield* this.run(a[3]);}return;}
    if(a[0]==="set"){const v=this.eval(a[3]),n=a[1],old=this.vars[n]??0;switch(a[2]){case "=":this.vars[n]=v;break;case "+=":case "++":this.vars[n]=old+v;break;case "-=":case "--":this.vars[n]=old-v;break;case "*=":this.vars[n]=old*v;break;case "/=":this.vars[n]=old/v;break;}yield;return;}
    if(a[0]==="expr" && a[1][0]==="call" && a[1][1]==="delay"){const ms=this.eval(a[1][2][0]);yield {delay:Math.max(0,Number(ms)||0)};return;}
    if(a[0]==="expr")this.eval(a[1]);yield;
  }
  *execute(){yield* this.run(this.functions.setup);while(true){yield* this.run(this.functions.loop);yield;}}
}
if(typeof module!=="undefined")module.exports=Sketch;


