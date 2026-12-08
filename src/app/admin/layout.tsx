import type { Metadata } from "next";
import "./admin.css";
export const metadata:Metadata={title:"Administração | Mundo Kito",robots:{index:false,follow:false}};
export default function AdminLayout({children}:{children:React.ReactNode}){return <div className="k-admin">{children}</div>;}
