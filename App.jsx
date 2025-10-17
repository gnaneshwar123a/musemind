import React, { useEffect, useRef, useState } from "react"
const api = path => fetch(path).then(r=>r.json())
export default function App(){
  const [ideas,setIdeas]=useState([])
  const [skip,setSkip]=useState(0)
  const [hasMore,setHasMore]=useState(true)
  const [show,setShow]=useState(false)
  const [text,setText]=useState("")
  const [tags,setTags]=useState("")
  const [mood,setMood]=useState("calm")
  const [loading,setLoading]=useState(false)
  const [dragOver,setDragOver]=useState(false)
  const [query,setQuery]=useState("")
  const editRef=useRef({})
  async function loadMore(reset=false){
    if(loading) return
    setLoading(true)
    const s = reset?0:skip
    const res = await api(`/api/ideas?skip=${s}&limit=20`)
    const data = res
    if(reset){
      setIdeas(data)
      setSkip(20)
    }else{
      setIdeas(prev=>[...prev,...data])
      setSkip(s+20)
    }
    if(data.length<20) setHasMore(false); else setHasMore(true)
    setLoading(false)
  }
  useEffect(()=>{loadMore(true)},[])
  useEffect(()=>{
    function onScroll(){
      if(!hasMore||loading) return
      const near = window.innerHeight + window.scrollY >= document.body.offsetHeight - 400
      if(near) loadMore()
    }
    window.addEventListener("scroll",onScroll)
    return()=>window.removeEventListener("scroll",onScroll)
  },[hasMore,loading,skip])
  function openModal(){setShow(true);setText("");setTags("");setMood("calm")}
  async function save(){
    const payload={text, tags: tags.split(",").map(t=>t.trim()).filter(Boolean), mood}
    const res = await fetch("/api/ideas",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}).then(r=>r.json())
    setIdeas(prev=>[res,...prev])
    setShow(false)
  }
  function onDragStart(e,id){e.dataTransfer.setData("id",id)}
  function onDragOver(e){e.preventDefault();setDragOver(true)}
  function onDragLeave(){setDragOver(false)}
  async function onDrop(e){e.preventDefault();setDragOver(false);const id=e.dataTransfer.getData("id");await fetch(`/api/ideas/${id}`,{method:"DELETE"});setIdeas(prev=>prev.filter(x=>x._id!==id))}
  function beginEdit(id,initial){editRef.current[id]=initial;setIdeas(prev=>prev.map(x=>x._id===id?{...x,editing:true}:x))}
  function changeEdit(id,val){editRef.current[id]=val;setIdeas(prev=>prev.map(x=>x._id===id?{...x,tmpText:val}:x))}
  async function commitEdit(id,x){
    const text = editRef.current[id] ?? x.text
    const res = await fetch(`/api/ideas/${id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({text})}).then(r=>r.json())
    setIdeas(prev=>prev.map(it=>it._id===id?res:it))
  }
  function filtered(){
    const q = query.trim().toLowerCase()
    if(!q) return ideas
    return ideas.filter(x=> (x.text||"").toLowerCase().includes(q) || (x.tags||[]).join(" ").toLowerCase().includes(q) || (x.mood||"").toLowerCase().includes(q))
  }
  return(<>
    <header>
      <div className="brand">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 2l2.39 4.84L20 8l-4 3.9.95 5.53L12 15.77 7.05 17.43 8 11.9 4 8l5.61-1.16L12 2z" stroke="white" strokeWidth="1.2"/></svg>
        <h1>MuseMind</h1>
        <div className="controls">
          <div className="search"><input placeholder="Search" value={query} onChange={e=>setQuery(e.target.value)}/><button className="ghost" onClick={()=>loadMore(true)}>Refresh</button></div>
          <button onClick={openModal}>+ Idea</button>
        </div>
      </div>
    </header>
    <div className="grid">
      {filtered().length===0&&<div className="empty">No ideas</div>}
      {filtered().map(x=>(
        <article key={x._id} className="card" draggable onDragStart={e=>onDragStart(e,x._id)} onDoubleClick={()=>beginEdit(x._id,x.text)}>
          <div className={"mood "+(x.mood||"calm")}></div>
          {x.editing?
            <div>
              <textarea className="inline-edit" value={x.tmpText??x.text} onChange={e=>changeEdit(x._id,e.target.value)} onBlur={()=>commitEdit(x._id,x)} autoFocus/>
            </div>:
            <div className="text">{x.text}</div>
          }
          <div className="chips">
            {(x.tags||[]).map((t,i)=>(<span key={i} className="tag">#{t}</span>))}
          </div>
        </article>
      ))}
      <small style={{opacity:.5,fontSize:'.7rem'}}>💡 Double-click to edit</small>

    </div>
    <div className={"bin "+(dragOver?"dragover":"")} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3 6h18M8 6v12a2 2 0 002 2h4a2 2 0 002-2V6M10 6V4a2 2 0 012-2h0a2 2 0 012 2v2" stroke="currentColor" strokeWidth="1.4"/></svg>
      Drag here to delete
    </div>
    <footer>© MuseMind</footer>
    {show&&<div className="modal" onClick={()=>setShow(false)}>
      <div className="dialog" onClick={e=>e.stopPropagation()}>
        <h3>New Idea</h3>
        <div className="field"><label>Text</label><textarea rows="5" value={text} onChange={e=>setText(e.target.value)} /></div>
        <div className="field"><label>Tags</label><input placeholder="comma separated" value={tags} onChange={e=>setTags(e.target.value)} /></div>
        <div className="field"><label>Mood</label><select value={mood} onChange={e=>setMood(e.target.value)}><option value="calm">calm</option><option value="happy">happy</option><option value="energetic">energetic</option><option value="melancholy">melancholy</option></select></div>
        <div style={{display:"flex",gap:".5rem",justifyContent:"flex-end"}}><button className="ghost" onClick={()=>setShow(false)}>Cancel</button><button onClick={save}>Save</button></div>
      </div>
    </div>}
  </>)
}