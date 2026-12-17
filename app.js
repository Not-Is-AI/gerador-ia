const promptBox=document.getElementById("prompt");
const count=document.getElementById("count");
const statusBox=document.getElementById("status");
const generateBtn=document.getElementById("generate");
const preview=document.getElementById("preview");
const empty=document.getElementById("empty");
const editor=document.getElementById("editor");
const downloadBtn=document.getElementById("download");
const updateBtn=document.getElementById("updatePreview");
let files={};
let activeFile="index.html";

promptBox.addEventListener("input",()=>count.textContent=`${promptBox.value.length} / 4000`);
document.querySelectorAll(".suggestion").forEach(button=>button.addEventListener("click",()=>{promptBox.value=button.textContent;promptBox.dispatchEvent(new Event("input"));promptBox.focus()}));

function makePreview(){
  const html=files["index.html"]||"";
  const css=files["style.css"]||"";
  const js=files["script.js"]||"";
  const safeCss=css.replace(/<\/style/gi,"<\\/style");
  const safeJs=js.replace(/<\/script/gi,"<\\/script");
  const doc=html
    .replace(/<link[^>]+href=["'][^"']*style\.css[^"']*["'][^>]*>/i,`<style>${safeCss}</style>`)
    .replace(/<script[^>]+src=["'][^"']*script\.js[^"']*["'][^>]*><\/script>/i,`<script>${safeJs}<\/script>`);
  preview.srcdoc=doc;
  empty.classList.add("hidden");
}
function selectFile(name){
  activeFile=name;editor.value=files[name]||"";
  document.getElementById("filename").textContent=name;
  document.querySelectorAll(".file").forEach(b=>b.classList.toggle("selected",b.dataset.file===name));
}
document.querySelectorAll(".file").forEach(b=>b.addEventListener("click",()=>selectFile(b.dataset.file)));
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{
  const code=b.dataset.view==="code";
  document.getElementById("previewView").classList.toggle("hidden",code);
  document.getElementById("codeView").classList.toggle("hidden",!code);
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("selected",t===b));
}));
generateBtn.addEventListener("click",async()=>{
  const prompt=promptBox.value.trim();
  if(!prompt){statusBox.textContent="Escreve primeiro uma descrição.";return}
  generateBtn.disabled=true;generateBtn.textContent="A gerar...";
  statusBox.textContent="A GreenCode está a construir a tua aplicação...";
  try{
    const response=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||"Erro desconhecido.");
    files=data.files;selectFile("index.html");makePreview();
    downloadBtn.disabled=false;updateBtn.disabled=false;
    document.getElementById("projectStatus").textContent="Projeto gerado com sucesso";
    document.getElementById("projectName").textContent=prompt.slice(0,35)+(prompt.length>35?"…":"");
    statusBox.textContent=data.message||"Aplicação criada!";
  }catch(error){statusBox.textContent=error.message}
  finally{generateBtn.disabled=false;generateBtn.textContent="✦ Gerar aplicação"}
});
updateBtn.addEventListener("click",()=>{files[activeFile]=editor.value;makePreview();statusBox.textContent="Pré-visualização atualizada."});
downloadBtn.addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(files,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");
  a.href=url;a.download="not-is-ai-project.json";a.click();URL.revokeObjectURL(url);
});

