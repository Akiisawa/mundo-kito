import { InputError } from "@/modules/settings/service";

export type QuoteInput = {
  name:string; phone:string; email:string; kind:"consulta"|"personalizado"; idea:string; quantity:number;
  productSlug:string; variant:string; dimensions:string; color:string; purpose:string; desiredDate:string;
  observations:string; submissionId:string;
};
export const maxFileBytes = 2 * 1024 * 1024;
export const maxFiles = 2;
export function parseQuote(form: FormData): QuoteInput {
  function field(key:string,max:number,required=false) {
    const raw=form.get(key) ?? "";
    if (typeof raw!=="string" || raw.length>max || (required && !raw.trim())) throw new InputError("Confira o campo " + key + ".");
    return raw.trim();
  }
  if (field("website",250)) throw new InputError("Não foi possível validar o formulário.",400);
  if (form.get("privacy") !== "on") throw new InputError("Confirme que leu as informações de privacidade.");
  const name=field("nome",120,true), phone=field("telefone",40,true).replace(/[^\d+]/g,""), email=field("email",254);
  if (!/^\+?\d{8,15}$/.test(phone)) throw new InputError("Informe um telefone válido com DDD.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError("Confira o endereço de e-mail.");
  const quantity=Number(field("quantidade",8) || 1);
  if (!Number.isInteger(quantity) || quantity<1 || quantity>100000) throw new InputError("A quantidade deve estar entre 1 e 100.000.");
  const desiredDate=field("data",10);
  if (desiredDate && (!/^\d{4}-\d\d-\d\d$/.test(desiredDate) || !Number.isFinite(Date.parse(desiredDate)) || new Date(desiredDate).toISOString().slice(0,10)!==desiredDate)) throw new InputError("Confira a data desejada.");
  const kind=field("tipo",20) || "personalizado";
  if (kind!=="consulta" && kind!=="personalizado") throw new InputError("Tipo de solicitação inválido.");
  const idea=field("ideia",4000,true);
  if (idea.length<10) throw new InputError("Conte um pouco mais sobre sua ideia, usando pelo menos 10 caracteres.");
  const submissionId=field("protocolo",40,true);
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(submissionId)) throw new InputError("Recarregue o formulário e tente novamente.");
  return {name,phone,email,kind,idea,quantity,desiredDate,submissionId,productSlug:field("produto",180),variant:field("variacao",160),
    dimensions:field("dimensoes",140),color:field("cor",140),purpose:field("finalidade",250),observations:field("observacoes",2000)};
}
