"use client";
export default function ErrorPage({reset}:{reset:()=>void}){return <div className="wrap page empty"><h1>O catálogo não carregou</h1><p>Confira sua conexão e tente novamente.</p><button onClick={reset} className="btn navy">Tentar novamente</button></div>}
