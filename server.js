"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const {suggest}=require("./assistant-api.js");
const files=new Map([
  ["/",["index.html","text/html"]],["/index.html",["index.html","text/html"]],
  ["/style.css",["style.css","text/css"]],["/designer.css",["designer.css","text/css"]],
  ["/connection-list.css",["connection-list.css","text/css"]],
  ["/theme.css",["theme.css","text/css"]],
  ["/typography.css",["typography.css","text/css"]],
  ...["editor-files.css","editor-syntax.css"].map(n=>["/"+n,[n,"text/css"]]),
  ...["nunito-latin.woff2","nunito-latin-ext.woff2"].map(n=>["/fonts/"+n,["fonts/"+n,"font/woff2"]]),
  ...["simulator.js","app.js","components.js","connection-list.js","designer.js","setups.js","vehicle.js","assistant.js","theme.js","editor.js","editor-assist.js"].map(n=>["/"+n,[n,"text/javascript"]])
]);
function json(res,status,data){
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});
  res.end(JSON.stringify(data));
}
http.createServer(async(req,res)=>{
  const url=(req.url||"/").split("?")[0];
  if(url==="/api/assistant/status"&&req.method==="GET"){
    return json(res,200,{configured:!!process.env.OPENAI_API_KEY});
  }
  if(url==="/api/assistant"&&req.method==="POST"){
    if(!process.env.OPENAI_API_KEY)return json(res,503,{error:"OpenAI bağlantısı yapılandırılmadı."});
    if(!String(req.headers["content-type"]||"").startsWith("application/json"))return json(res,400,{error:"JSON gerekli."});
    try{
      let body="";
      for await(const chunk of req){body+=chunk;if(body.length>60000)throw Error("İstek çok büyük.");}
      const result=await suggest(JSON.parse(body),{key:process.env.OPENAI_API_KEY,model:process.env.OPENAI_MODEL||"gpt-5-mini"});
      return json(res,200,result);
    }catch(e){return json(res,400,{error:e.message||"İstek tamamlanamadı."});}
  }
  if(req.method!=="GET"){res.writeHead(405);res.end();return;}
  const entry=files.get(url);
  if(!entry){res.writeHead(404);res.end();return;}
  fs.readFile(path.join(__dirname,entry[0]),(err,data)=>{
    if(err){res.writeHead(500);res.end();return;}
    res.writeHead(200,{"Content-Type":entry[1].startsWith("font/")?entry[1]:entry[1]+"; charset=utf-8","Cache-Control":"no-store"});res.end(data);
  });
}).listen(8765,"127.0.0.1",()=>console.log("VoltStudio: http://127.0.0.1:8765"));

