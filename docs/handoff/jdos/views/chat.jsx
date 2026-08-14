/* ═══════════════════════════════════════════════════════════════
   TEAM CHAT — channels, DMs, mentions, reactions, threads, pins,
   search, file sharing, channel management, record linking
═══════════════════════════════════════════════════════════════ */
const CHAT_EMOJIS = ["👍","🎉","✅","👀","❤️"];

function chatDmKey(a,b){ return "dm::"+[a,b].sort().join("::"); }

function findRecordLink(text, state){
  const client = state.clients.find(c=>text.toLowerCase().includes(c.name.toLowerCase()));
  if(client) return {label:client.name, link:"clients"};
  return null;
}

function Chat({ go }){
  const { state, actions, role, roster } = useJDOS();
  const [channel,setChannel] = useState(state.chatChannels[0]);
  const [text,setText] = useState(()=>{ try{return JSON.parse(localStorage.getItem("jdos_chat_drafts")||"{}")[state.chatChannels[0]]||"";}catch{return "";} });
  const [mentionOpen,setMentionOpen] = useState(false);
  const [replyTo,setReplyTo] = useState(null);
  const [editingId,setEditingId] = useState(null);
  const [editText,setEditText] = useState("");
  const [q,setQ] = useState("");
  const [searchOpen,setSearchOpen] = useState(false);
  const [highlightId,setHighlightId] = useState(null);
  const [newChannelName,setNewChannelName] = useState("");
  const [showNewChannel,setShowNewChannel] = useState(false);
  const [showSaved,setShowSaved] = useState(false);
  const me = role.person || role.label;
  const feedRef = useRef();
  const fileRef = useRef();
  const msgRefs = useRef({});
  const typingTimeout = useRef();

  const isDm = channel.startsWith("dm::");
  const messages = state.chatMessages.filter(m=>m.channel===channel).sort((a,b)=>a.at.localeCompare(b.at));
  const searchHits = q ? messages.filter(m=>!m.deleted && m.text.toLowerCase().includes(q.toLowerCase())) : [];
  const pinned = messages.filter(m=>m.pinned && !m.deleted);
  const others = roster.filter(r=>r!==me);
  const starred = state.chatStarred?.[me]||[];
  const allStarredMessages = state.chatMessages.filter(m=>starred.includes(m.id)&&!m.deleted);

  const typingNow = Object.entries(state.chatTyping?.[channel]||{}).filter(([p,t])=>p!==me && Date.now()-t<4000).map(([p])=>p);

  useEffect(()=>{ if(feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight; },[messages.length,channel]);
  useEffect(()=>{ actions.markChatRead(channel, me); },[channel, messages.length]);
  useEffect(()=>{
    try{ const d=JSON.parse(localStorage.getItem("jdos_chat_drafts")||"{}"); setText(d[channel]||""); }catch{ setText(""); }
    setReplyTo(null); setMentionOpen(false);
  },[channel]);
  useEffect(()=>{
    try{ const d=JSON.parse(localStorage.getItem("jdos_chat_drafts")||"{}"); d[channel]=text; localStorage.setItem("jdos_chat_drafts",JSON.stringify(d)); }catch{}
  },[text]);

  function lastActivity(key){ const ms = state.chatMessages.filter(m=>m.channel===key); return ms.length ? ms[ms.length-1].at : null; }
  function isUnread(key){
    const last = lastActivity(key); if(!last) return false;
    const read = state.chatReadState?.[me]?.[key];
    return !read || new Date(last)>new Date(read);
  }
  function onType(v){
    setText(v); setMentionOpen(v.endsWith("@"));
    actions.setChatTyping(channel, me);
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(()=>actions.clearChatTyping(channel, me), 2500);
  }

  function send(){
    if(!text.trim()) return;
    const trimmed = text.trim();
    if(trimmed.startsWith("/task")){
      const rest = trimmed.replace(/^\/task\s*/,"");
      const mentionMatch = rest.match(/^@([A-Za-z ]+?)(?=\s|$)/);
      const assignee = mentionMatch && roster.includes(mentionMatch[1]) ? mentionMatch[1] : me;
      const title = (mentionMatch ? rest.slice(mentionMatch[0].length) : rest).trim() || "Untitled task (from chat)";
      actions.addTask({title, description:`Created from #${channel} by ${me}`, assignee, assignedBy:me, dueDate:"", status:"Todo", priority:"medium", clientId:null});
      actions.addChatMessage(channel, `✅ Task created: "${title}" → assigned to ${assignee}`, me, {system:true});
      setText(""); actions.clearChatTyping(channel, me);
      return;
    }
    actions.addChatMessage(channel, text, me, {replyToId:replyTo?.id||null});
    setText(""); setReplyTo(null); setMentionOpen(false);
    actions.clearChatTyping(channel, me);
  }
  function handleAttach(e){
    const file=e.target.files[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=()=>actions.addChatMessage(channel, text||`📎 ${file.name}`, me, {attachments:[{id:Math.random().toString(36).slice(2),name:file.name,dataUrl:reader.result,isImage:file.type.startsWith("image/")}]});
    reader.readAsDataURL(file);
    e.target.value=""; setText("");
  }
  function saveEdit(id){ if(editText.trim()) actions.editChatMessage(id, editText); setEditingId(null); }
  function jumpTo(id){
    setQ(""); setSearchOpen(false);
    setTimeout(()=>{
      const el = msgRefs.current[id];
      if(el){ el.scrollIntoView({block:"center"}); setHighlightId(id); setTimeout(()=>setHighlightId(null),1800); }
    },50);
  }

  function renderText(t){
    const parts = t.split(/(@channel|@here|@[A-Za-z ]+?(?=[ .,!?]|$))/g);
    return parts.map((p,i)=> (p==="@channel"||p==="@here"||(p.startsWith("@")&&roster.includes(p.slice(1)))) ? <span key={i} className="jdch-mention">{p}</span> : p);
  }

  return (
    <div>
      <TopBar title="Team Chat" sub="Internal messaging across the whole team" go={go}/>
      <div className="jdch-layout">
        <div className="jdch-channels">
          <span className="jdch-section-label">Channels</span>
          {state.chatChannels.map(c=>(
            <div key={c} className="jdch-channel-row">
              <button className={"jdch-channel"+(channel===c?" active":"")} onClick={()=>setChannel(c)}>
                <span className="jdch-channel__hash">#</span>{c}
                {isUnread(c) && channel!==c && <span className="jdch-unread-dot"/>}
              </button>
              {c!==state.chatChannels[0] && <button className="jdch-channel-archive" title="Archive channel" onClick={()=>{if(confirm(`Archive #${c}?`)){actions.archiveChatChannel(c); if(channel===c) setChannel(state.chatChannels[0]);}}}>✕</button>}
            </div>
          ))}
          {showNewChannel ? (
            <div className="jdch-newchannel">
              <input autoFocus placeholder="channel-name" value={newChannelName} onChange={e=>setNewChannelName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){actions.addChatChannel(newChannelName);setChannel(newChannelName.trim());setNewChannelName("");setShowNewChannel(false);}}}/>
              <button onClick={()=>{actions.addChatChannel(newChannelName);setChannel(newChannelName.trim());setNewChannelName("");setShowNewChannel(false);}}>Add</button>
            </div>
          ) : (
            <button className="jdch-newchannel-btn" onClick={()=>setShowNewChannel(true)}>+ New channel</button>
          )}

          <span className="jdch-section-label" style={{marginTop:"1rem"}}>Direct Messages</span>
          {others.map(p=>{
            const key = chatDmKey(me,p);
            return (
              <button key={p} className={"jdch-channel"+(channel===key?" active":"")} onClick={()=>setChannel(key)}>
                <Avatar name={p} size="sm"/>{p}
                {isUnread(key) && channel!==key && <span className="jdch-unread-dot"/>}
              </button>
            );
          })}
        </div>
        <div className="jdch-thread">
          <div className="jdch-thread__head">
            <strong>{isDm ? `${others.find(p=>chatDmKey(me,p)===channel)||"DM"}` : `# ${channel}`}</strong>
            <div style={{display:"flex",gap:".5rem",alignItems:"center",position:"relative"}}>
              <input className="jdch-search" placeholder="Search this conversation…" value={q} onChange={e=>{setQ(e.target.value);setSearchOpen(true);}} onFocus={()=>setSearchOpen(true)}/>
              {searchOpen && q && (
                <div className="jdch-search-results">
                  {searchHits.length===0 && <div className="jdch-search-empty">No matches.</div>}
                  {searchHits.map(m=>(
                    <button key={m.id} onClick={()=>jumpTo(m.id)}><strong>{m.author}</strong> {m.text.slice(0,50)}{m.text.length>50?"…":""}</button>
                  ))}
                </div>
              )}
              <button className="btn btn--ghost btn--sm" onClick={()=>setShowSaved(true)}>⭐ Saved ({starred.length})</button>
            </div>
          </div>
          {pinned.length>0 && (
            <div className="jdch-pins">
              <span className="mono">📌 PINNED</span>
              {pinned.map(m=><span key={m.id} className="jdch-pin-item">{m.author}: {m.text.slice(0,60)}{m.text.length>60?"…":""} <button onClick={()=>actions.togglePinChatMessage(m.id)}>unpin</button></span>)}
            </div>
          )}
          <div className="jdch-feed" ref={feedRef}>
            {messages.map(m=>{
              const parent = m.replyToId ? messages.find(x=>x.id===m.replyToId) : null;
              const recLink = !m.deleted ? findRecordLink(m.text, state) : null;
              const mine = m.author===me;
              const isStarred = starred.includes(m.id);
              const isLast = m===messages[messages.length-1];
              const otherDmPerson = isDm ? others.find(p=>chatDmKey(me,p)===channel) : null;
              const seenByOther = isDm && mine && isLast && !m.deleted && (()=>{ const t=state.chatReadState?.[otherDmPerson]?.[channel]; return t && new Date(t)>=new Date(m.at); })();
              return (
                <div key={m.id} ref={el=>{if(el) msgRefs.current[m.id]=el;}} className={"jdch-msg"+(highlightId===m.id?" jdch-msg--highlight":"")}>
                  <Avatar name={m.author}/>
                  <div className="jdch-msg__body">
                    <div className="jdch-msg__head"><strong>{m.author}</strong><span className="mono">{new Date(m.at).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</span>{m.edited && <span className="mono">(edited)</span>}{m.pinned && <span title="Pinned">📌</span>}{m.system && <span className="mono">SYSTEM</span>}</div>
                    {parent && <div className="jdch-reply-preview">↩ {parent.author}: {parent.deleted?"message deleted":parent.text.slice(0,60)}</div>}
                    {m.deleted ? (
                      <p className="jdch-deleted">Message deleted</p>
                    ) : editingId===m.id ? (
                      <div className="jdch-edit-row">
                        <input value={editText} onChange={e=>setEditText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter") saveEdit(m.id);}}/>
                        <button className="btn btn--ghost btn--sm" onClick={()=>saveEdit(m.id)}>Save</button>
                        <button className="btn btn--ghost btn--sm" onClick={()=>setEditingId(null)}>Cancel</button>
                      </div>
                    ) : (
                      <p>{renderText(m.text)}</p>
                    )}
                    {(m.attachments||[]).length>0 && (
                      <div className="jdch-attachments">
                        {m.attachments.map(a=>(
                          <div key={a.id} className="jdch-attachment">
                            {a.isImage ? <img src={a.dataUrl} alt={a.name}/> : <div className="jdch-attachment__file">📄</div>}
                            <span>{a.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {recLink && <button className="jdch-reclink" onClick={()=>go(recLink.link)}>🔗 {recLink.label}</button>}
                    {!m.deleted && (
                      <div className="jdch-reactions">
                        {CHAT_EMOJIS.map(em=>{
                          const users = m.reactions?.[em]||[];
                          if(users.length===0) return null;
                          return <button key={em} className={"jdch-reaction"+(users.includes(me)?" mine":"")} onClick={()=>actions.toggleChatReaction(m.id,em,me)} title={users.join(", ")}>{em} {users.length}</button>;
                        })}
                        <div className="jdch-msg-actions">
                          {CHAT_EMOJIS.map(em=><button key={em} onClick={()=>actions.toggleChatReaction(m.id,em,me)}>{em}</button>)}
                          <button onClick={()=>setReplyTo(m)}>↩ Reply</button>
                          <button onClick={()=>actions.togglePinChatMessage(m.id)}>{m.pinned?"Unpin":"📌 Pin"}</button>
                          <button onClick={()=>actions.toggleStarMessage(m.id,me)}>{isStarred?"⭐ Starred":"☆ Star"}</button>
                          {mine && <button onClick={()=>{setEditingId(m.id);setEditText(m.text);}}>Edit</button>}
                          {mine && <button onClick={()=>{if(confirm("Delete this message?")) actions.deleteChatMessage(m.id);}}>Delete</button>}
                        </div>
                      </div>
                    )}
                    {seenByOther && <div className="jdch-seen">Seen {new Date(state.chatReadState[otherDmPerson][channel]).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</div>}
                  </div>
                </div>
              );
            })}
            {messages.length===0 && <div className="jd-empty-state">No messages yet.</div>}
            {typingNow.length>0 && <div className="jdch-typing">{typingNow.join(", ")} {typingNow.length>1?"are":"is"} typing…</div>}
          </div>
          {replyTo && (
            <div className="jdch-replying">
              <span>↩ Replying to {replyTo.author}: {replyTo.text.slice(0,50)}</span>
              <button onClick={()=>setReplyTo(null)}>✕</button>
            </div>
          )}
          <div className="jdch-composer" style={{position:"relative"}}>
            <input placeholder={isDm?`Message ${others.find(p=>chatDmKey(me,p)===channel)}…`:`Message #${channel}… try @${others[0]||"Name"} or /task`} value={text} onChange={e=>onType(e.target.value)} onKeyDown={e=>{if(e.key==="Enter") send();}}/>
            {mentionOpen && (
              <div className="jdch-mention-menu">
                {roster.map(r=><button key={r} onClick={()=>{setText(t=>t+r+" ");setMentionOpen(false);}}>{r}</button>)}
              </div>
            )}
            <input ref={fileRef} type="file" style={{display:"none"}} onChange={handleAttach}/>
            <button className="btn btn--ghost btn--sm" onClick={()=>fileRef.current.click()}>📎</button>
            <button className="btn btn--primary btn--sm" onClick={send} disabled={!text.trim()}>Send</button>
          </div>
        </div>
      </div>
      {showSaved && (
        <div className="jd-palette-backdrop" onClick={()=>setShowSaved(false)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"75vh",overflowY:"auto"}}>
              <span className="eyebrow">⭐ Saved messages</span>
              <div style={{display:"flex",flexDirection:"column",gap:".6rem",marginTop:"1rem"}}>
                {allStarredMessages.map(m=>(
                  <div key={m.id} className="jdch-saved-item">
                    <div><strong>{m.author}</strong><span className="mono">{m.channel.startsWith("dm::")?"DM":"#"+m.channel} · {new Date(m.at).toLocaleDateString()}</span></div>
                    <p>{m.text}</p>
                    <div style={{display:"flex",gap:".5rem"}}>
                      <button className="btn btn--ghost btn--sm" onClick={()=>{setChannel(m.channel);setShowSaved(false);setTimeout(()=>jumpTo(m.id),100);}}>Jump to message</button>
                      <button className="btn btn--ghost btn--sm" onClick={()=>actions.toggleStarMessage(m.id,me)}>Unstar</button>
                    </div>
                  </div>
                ))}
                {allStarredMessages.length===0 && <div className="jd-empty-state">No saved messages yet — star any message to bookmark it here.</div>}
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`
        .jdch-layout{display:grid;grid-template-columns:220px 1fr;gap:1rem;height:660px}
        .jdch-channels{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:.7rem;display:flex;flex-direction:column;gap:.2rem;overflow-y:auto}
        .jdch-section-label{font-size:9.5px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase;padding:.4rem .5rem 0}
        .jdch-channel-row{display:flex;align-items:center;gap:.2rem}
        .jdch-channel{display:flex;align-items:center;gap:.4rem;padding:.55rem .6rem;border-radius:6px;font-size:12.5px;color:var(--muted);text-align:left;flex:1;min-width:0}
        .jdch-channel:hover{background:var(--surface-2)}
        .jdch-channel.active{background:var(--teal-ink);color:var(--snow)}
        .jdch-channel__hash{opacity:.6}
        .jdch-unread-dot{width:7px;height:7px;border-radius:50%;background:var(--orange);margin-left:auto;flex-shrink:0}
        .jdch-channel-archive{font-size:10px;color:var(--muted);padding:.3rem}
        .jdch-channel-archive:hover{color:var(--heart)}
        .jdch-newchannel-btn{padding:.5rem .6rem;font-size:11.5px;color:var(--teal);text-align:left}
        .jdch-newchannel{display:flex;gap:.3rem;padding:.3rem}
        .jdch-newchannel input{flex:1;padding:.4rem .5rem;border:1px solid var(--border);border-radius:6px;font-size:11.5px;min-width:0}
        .jdch-newchannel button{font-size:11px;color:var(--teal)}

        .jdch-thread{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);display:flex;flex-direction:column;overflow:hidden}
        .jdch-thread__head{padding:.9rem 1.2rem;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:1rem}
        .jdch-thread__head strong{font-family:var(--font-display);font-size:14px;color:var(--teal-ink);white-space:nowrap}
        .jdch-search{padding:.45rem .7rem;border:1px solid var(--border);border-radius:8px;font-size:12px;width:220px}
        .jdch-pins{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;padding:.5rem 1.2rem;background:color-mix(in oklab,var(--orange) 6%,var(--surface));border-bottom:1px solid var(--border);font-size:11px}
        .jdch-pins .mono{color:var(--muted);font-size:9.5px}
        .jdch-pin-item{color:var(--teal-ink)}
        .jdch-pin-item button{color:var(--heart);font-size:10px;margin-left:.3rem}
        .jdch-feed{flex:1;overflow-y:auto;padding:1.2rem;display:flex;flex-direction:column;gap:1rem}
        .jdch-msg{display:flex;gap:.7rem;align-items:flex-start}
        .jdch-msg__body{flex:1;min-width:0}
        .jdch-msg__head{display:flex;gap:.6rem;align-items:baseline;flex-wrap:wrap}
        .jdch-msg__head strong{font-size:12.5px;color:var(--teal-ink)}
        .jdch-msg__head .mono{font-size:10px;color:var(--muted)}
        .jdch-msg p{font-size:13px;color:var(--teal-ink);margin-top:.2rem;line-height:1.5}
        .jdch-deleted{font-size:12px;color:var(--muted);font-style:italic;margin-top:.2rem}
        .jdch-mention{background:color-mix(in oklab,var(--orange) 15%,transparent);color:var(--orange-deep);padding:0 .25rem;border-radius:4px;font-weight:600}
        .jdch-reply-preview{font-size:11px;color:var(--muted);background:var(--surface-2);border-radius:6px;padding:.3rem .6rem;margin-top:.3rem;display:inline-block}
        .jdch-edit-row{display:flex;gap:.4rem;margin-top:.3rem}
        .jdch-edit-row input{flex:1;padding:.4rem .6rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px}
        .jdch-attachments{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.4rem}
        .jdch-attachment{display:flex;flex-direction:column;align-items:center;gap:.2rem;font-size:9.5px;background:var(--surface-2);padding:.4rem;border-radius:6px;width:76px;text-align:center}
        .jdch-attachment img{width:100%;height:44px;object-fit:cover;border-radius:4px}
        .jdch-attachment__file{width:100%;height:44px;display:grid;place-items:center;font-size:18px}
        .jdch-reclink{margin-top:.4rem;font-size:11px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:.25rem .6rem;color:var(--teal-ink)}
        .jdch-reactions{display:flex;gap:.3rem;align-items:center;margin-top:.4rem;flex-wrap:wrap}
        .jdch-reaction{font-size:11px;background:var(--surface-2);border:1px solid var(--border);border-radius:999px;padding:.15rem .5rem}
        .jdch-reaction.mine{border-color:var(--teal);background:color-mix(in oklab,var(--teal) 12%,var(--surface))}
        .jdch-msg-actions{display:flex;gap:.3rem;opacity:0;transition:opacity .1s;flex-wrap:wrap}
        .jdch-msg:hover .jdch-msg-actions{opacity:1}
        .jdch-msg-actions button{font-size:10.5px;color:var(--muted);padding:.15rem .4rem;border-radius:4px}
        .jdch-msg-actions button:hover{background:var(--surface-2);color:var(--teal-ink)}
        .jdch-replying{display:flex;justify-content:space-between;align-items:center;padding:.5rem 1.2rem;background:var(--surface-2);font-size:11.5px;color:var(--teal-ink);border-top:1px solid var(--border)}
        .jdch-replying button{color:var(--heart)}
        .jdch-composer{display:flex;gap:.6rem;padding:1rem;border-top:1px solid var(--border)}
        .jdch-composer input{flex:1;padding:.6rem .8rem;border:1px solid var(--border);border-radius:8px;font-size:13px}
        .jdch-mention-menu{position:absolute;bottom:100%;left:1rem;background:var(--surface);border:1px solid var(--border);border-radius:8px;box-shadow:var(--shadow);display:flex;flex-direction:column;max-height:180px;overflow-y:auto;z-index:5}
        .jdch-mention-menu button{padding:.5rem .9rem;text-align:left;font-size:12.5px;color:var(--teal-ink)}
        .jdch-mention-menu button:hover{background:var(--surface-2)}
        @media(max-width:900px){.jdch-layout{grid-template-columns:1fr;height:auto}.jdch-channels{flex-direction:row;flex-wrap:wrap;overflow-x:auto}.jdch-thread{min-height:400px}.jdch-search{width:140px}}
        .jdch-search-results{position:absolute;top:100%;right:0;margin-top:.3rem;background:var(--surface);border:1px solid var(--border);border-radius:8px;box-shadow:var(--shadow);width:280px;max-height:220px;overflow-y:auto;z-index:6}
        .jdch-search-results button{display:block;width:100%;text-align:left;padding:.5rem .8rem;font-size:11.5px;color:var(--teal-ink)}
        .jdch-search-results button:hover{background:var(--surface-2)}
        .jdch-search-results button strong{color:var(--teal-ink);margin-right:.3rem}
        .jdch-search-empty{padding:.6rem .8rem;font-size:11.5px;color:var(--muted)}
        .jdch-msg--highlight{animation:jdch-flash 1.8s ease}
        @keyframes jdch-flash{0%{background:color-mix(in oklab,var(--orange) 20%,transparent);border-radius:8px}100%{background:transparent}}
        .jdch-typing{font-size:11.5px;color:var(--muted);font-style:italic;padding:.3rem .2rem}
        .jdch-seen{font-size:10px;color:var(--muted);margin-top:.2rem;text-align:right}
        .jdch-saved-item{background:var(--surface-2);border-radius:8px;padding:.7rem .9rem}
        .jdch-saved-item>div:first-child{display:flex;justify-content:space-between;font-size:11.5px}
        .jdch-saved-item strong{color:var(--teal-ink)}
        .jdch-saved-item .mono{color:var(--muted);font-size:9.5px}
        .jdch-saved-item p{font-size:12.5px;color:var(--teal-ink);margin:.3rem 0}
      `}</style>
    </div>
  );
}
window.Chat = Chat;
