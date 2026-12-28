let revision=0;
function showReports(list){
  const host=document.querySelector("#insights");
  const version=++revision;
  host.replaceChildren();
  host.hidden=!list.length;
  if(!list.length)return;
  const node=(tag,text)=>{
    const element=document.createElement(tag);
    element.textContent=text;
    return element;
  };
  const label=node("label","Booking tools · times in IST");
  const select=document.createElement("select");
  label.append(select);
  select.add(new Option("Select a view",""));
  const groups=new Map();
  for(const item of list){
    if(!groups.has(item.section)){
      const group=document.createElement("optgroup");
      group.label=item.section;
      groups.set(item.section,group);
      select.append(group);
    }
    groups.get(item.section).append(new Option(item.title,item.id));
  }
  const result=node("div","");
  result.setAttribute("aria-live","polite");
  host.append(label,result);
  let request=0;
  select.onchange=async()=>{
    const ticket=++request;
    result.replaceChildren();
    if(!select.value)return;
    result.textContent="Loading…";
    try{
      const data=await api("report",{view:select.value});
      if(ticket!==request || version!==revision)return;
      result.replaceChildren(node("p",data.note));
      if(!data.rows.length){
        result.append(node("p","No matching records yet."));
        return;
      }
      const table=document.createElement("table");
      table.createCaption().textContent=data.title;
      const headings=table.createTHead().insertRow();
      for(const title of data.columns){
        const th=node("th",title);
        th.scope="col";
        headings.append(th);
      }
      const body=table.createTBody();
      const search=node("input","");
      search.type="search";
      search.placeholder="Filter results";
      search.setAttribute("aria-label","Filter results");
      const count=node("p","");
      const more=node("button","Show more");
      let visible,limit;
      function render(){
        body.replaceChildren();
        for(const row of visible.slice(0,limit)){
          const tr=body.insertRow();
          for(const value of row)tr.insertCell().textContent=value;
        }
        count.textContent=Math.min(limit,visible.length)+" of "+visible.length+" rows";
        more.hidden=limit>=visible.length;
      }
      search.oninput=()=>{
        visible=data.rows.filter(row=>row.join(" ").toLowerCase().includes(search.value.trim().toLowerCase()));
        limit=25;
        render();
      };
      more.onclick=()=>{limit+=25;render()};
      search.oninput();
      result.append(search,count,table,more);
    }catch(error){
      if(ticket===request)result.textContent=error.message;
    }
  };
}
