function Login(){
  const { actions, ROLE_DEFS } = useJDOS();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const staffRoles = Object.entries(ROLE_DEFS).filter(([,r])=>r.kind==="staff");
  const clientRoles = Object.entries(ROLE_DEFS).filter(([,r])=>r.kind==="client");

  function submit(e){
    e.preventDefault();
    // Demo auth: any credentials sign in as MD
    actions.login("md");
  }

  return (
    <div className="jdl-stage">
      <div className="jdl-card">
        <div className="jdl-brand">
          <div className="jd-rail__mark" style={{width:36,height:36}}>J</div>
          <span>JD OS</span>
        </div>
        <span className="eyebrow">Jameela DigiFirm Operating System</span>
        <h1 style={{marginTop:".5rem",fontSize:"clamp(1.5rem,2.4vw,2rem)"}}>Sign in</h1>

        <form onSubmit={submit} className="jdl-form">
          <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@jameeladigifirm.com"/></label>
          <label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/></label>
          <button className="btn btn--primary" style={{justifyContent:"center"}}>Sign in →</button>
        </form>

        <div className="jdl-divider"><span>or preview a role instantly</span></div>

        <div className="jdl-quick">
          <span className="mono jdl-quick__label">STAFF</span>
          <div className="jdl-quick__grid">
            {staffRoles.map(([k,r])=>(
              <button key={k} className="jdl-quick__btn" onClick={()=>actions.login(k)}>{r.label}</button>
            ))}
          </div>
          <span className="mono jdl-quick__label">CLIENT PORTAL</span>
          <div className="jdl-quick__grid">
            {clientRoles.map(([k,r])=>(
              <button key={k} className="jdl-quick__btn" onClick={()=>actions.login(k)}>{r.clientName}</button>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .jdl-stage{min-height:100vh;display:grid;place-items:center;background:var(--surface-2);padding:2rem}
        .jdl-card{width:min(460px,100%);background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);padding:2rem;box-shadow:var(--shadow)}
        .jdl-brand{display:flex;align-items:center;gap:.6rem;margin-bottom:1.4rem;font-family:var(--font-display);font-weight:700;font-size:15px;color:var(--teal-ink)}
        .jdl-form{display:flex;flex-direction:column;gap:.9rem;margin-top:1.4rem}
        .jdl-form label{display:flex;flex-direction:column;gap:.35rem;font-size:11px;font-family:var(--font-mono);letter-spacing:.08em;color:var(--muted);text-transform:uppercase}
        .jdl-form input{padding:.7rem .8rem;border:1px solid var(--border);border-radius:8px;font-size:13.5px;font-family:var(--font-body);color:var(--teal-ink)}
        .jdl-form input:focus{outline:none;border-color:var(--teal)}
        .jdl-divider{display:flex;align-items:center;gap:.8rem;margin:1.5rem 0 1rem;font-size:11px;color:var(--muted)}
        .jdl-divider::before,.jdl-divider::after{content:"";flex:1;height:1px;background:var(--border)}
        .jdl-quick__label{display:block;margin:.8rem 0 .5rem;letter-spacing:.14em;color:var(--muted)}
        .jdl-quick__grid{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
        .jdl-quick__btn{padding:.6rem .7rem;border:1px solid var(--border);border-radius:8px;font-size:12px;background:var(--surface-2);color:var(--teal-ink);text-align:left}
        .jdl-quick__btn:hover{border-color:var(--teal);background:var(--surface)}
      `}</style>
    </div>
  );
}
window.Login = Login;
