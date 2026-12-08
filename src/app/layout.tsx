import type { Metadata } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default:"Mundo Kito | Personalizados 3D", template:"%s | Mundo Kito" },
  description:"Um mundo onde a criatividade ganha forma. Explore peças em impressão 3D e compartilhe sua ideia com a Mundo Kito Personalizados 3D.",
  icons:{icon:"/brand/kito.webp"},
  openGraph:{
    type:"website",
    locale:"pt_BR",
    siteName:"Mundo Kito Personalizados 3D",
    title:"Mundo Kito | Personalizados 3D",
    description:"Um mundo onde a criatividade ganha forma. Explore peças em impressão 3D e compartilhe sua ideia com a Mundo Kito Personalizados 3D.",
    images:[{url:"/brand/kito.webp",alt:"Mundo Kito Personalizados 3D"}]
  },
  twitter:{
    card:"summary_large_image",
    title:"Mundo Kito | Personalizados 3D",
    description:"Explore peças em impressão 3D e compartilhe sua ideia com a Mundo Kito Personalizados 3D.",
    images:["/brand/kito.webp"]
  }
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="pt-BR"><body>{children}</body></html>;
}
