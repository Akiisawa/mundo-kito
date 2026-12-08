# Plano de Evolução para E-commerce e Gestão de Produção 3D

A arquitetura atual foi construída especificamente para que a transformação da **Mundo Kito Personalizados 3D** de catálogo digital em e-commerce completo aconteça **por adição de módulos e migrations**, sem reconstruir a aplicação nem o banco de dados.

---

## 1. Travas atuais e matriz de dependências de Feature Flags

As flags comerciais já existem na tabela `feature_flags`, protegidas tanto no serviço (`src/modules/settings/service.ts`) quanto na constraint `commercial_modules_disabled` do PostgreSQL.

Na fase de e-commerce, a nova migration removerá a constraint de bloqueio estático e ativará validação de dependências:

| Flag | Depende de | Pré-requisitos obrigatórios |
|---|---|---|
| `customerAccountsEnabled` | `catalogEnabled` | Módulo de autenticação de clientes + política LGPD atualizada |
| `cartEnabled` | `catalogEnabled`, `showProductPrices` | Tabelas `carts`/`cart_items` + serviço de carrinho |
| `shippingEnabled` | `cartEnabled` | Dimensões/peso cadastrados + provedor de frete/retirada configurado |
| `paymentsEnabled` | `cartEnabled` | Gateway configurado (chaves no servidor + webhook com assinatura validada) |
| `checkoutEnabled` | `cartEnabled`, `paymentsEnabled`, `shippingEnabled` | Fluxo de criação de pedido transacional + idempotência |
| `ecommerceEnabled` | `checkoutEnabled` | Todos os módulos acima ativos e validados |

---

## 2. Expansão do modelo de dados (próximas migrations)

As entidades abaixo conectam-se diretamente às tabelas atuais (`products`, `product_variants`, `users`, `quote_requests`) sem quebrar chaves existentes:

### Clientes e endereços
- `customers` (`id`, `email` unique, `name`, `phone`, `document_encrypted`, `password_hash`, `active`, `created_at`)
- `customer_addresses` (`id`, `customer_id` FK, `label`, `recipient`, `postal_code`, `street`, `number`, `complement`, `neighborhood`, `city`, `state`, `is_default`)

### Carrinho e cupons
- `carts` (`id`, `customer_id` FK nullable, `session_digest`, `coupon_id` FK nullable, `expires_at`, `updated_at`)
- `cart_items` (`id`, `cart_id` FK, `product_id` FK, `variant_id` FK nullable, `quantity`, `customization_notes`, `created_at`)
- `coupons` (`id`, `code` unique, `discount_type` (`percent`|`fixed_cents`), `discount_value`, `min_order_cents`, `max_uses`, `used_count`, `starts_at`, `ends_at`, `active`)

### Pedidos com snapshot histórico imutável
- `orders` (`id`, `order_number` unique, `customer_id` FK, `quote_request_id` FK nullable — permite converter um orçamento aprovado em pedido!, `status`, `subtotal_cents`, `discount_cents`, `shipping_cents`, `total_cents`, `shipping_address_snapshot`, `created_at`, `updated_at`)
- `order_items` (`id`, `order_id` FK, `product_id` FK ON DELETE SET NULL, `variant_id` FK ON DELETE SET NULL, `sku_snapshot`, `name_snapshot`, `variant_snapshot`, `unit_price_cents`, `quantity`, `customization_snapshot`) — **preserva histórico imutável** mesmo se o produto for editado ou arquivado no futuro.
- `order_status_history` (`id`, `order_id` FK, `status`, `user_id` FK nullable, `note`, `created_at`)

### Pagamentos e entregas
- `payments` (`id`, `order_id` FK, `provider`, `provider_reference` unique, `method` (`pix`|`credit_card`), `status`, `amount_cents`, `idempotency_key` unique, `paid_at`, `created_at`)
- `shipments` (`id`, `order_id` FK, `delivery_mode` (`shipping`|`pickup`), `carrier`, `service_code`, `tracking_code`, `estimated_days`, `cost_cents`, `status`, `shipped_at`, `delivered_at`)

### Estoque físico vs. Capacidade de fabricação 3D
Conforme diretriz do projeto, estoque pronto e fila de impressão permanecem separados:
- `inventory_movements` (`id`, `product_id`, `variant_id`, `kind` (`in`|`out`|`reserve`|`release`|`adjust`), `quantity`, `reference_type`, `reference_id`, `created_at`) — somente para peças de pronta entrega.
- `printers` (`id`, `name`, `build_volume_mm`, `status`, `daily_capacity_minutes`)
- `filament_spools` (`id`, `material_id` FK, `color`, `brand`, `remaining_grams`, `active`)
- `production_orders` (`id`, `order_item_id` FK nullable, `quote_request_id` FK nullable, `printer_id` FK nullable, `estimated_print_minutes`, `estimated_filament_grams`, `priority`, `status` (`queued`|`printing`|`post_processing`|`quality_check`|`done`|`failed`), `scheduled_for`, `completed_at`)

---

## 3. Estratégia desacoplada para provedores brasileiros

Todos os serviços externos devem ser implementados atrás de interfaces TypeScript em `src/modules/<dominio>/providers/`:

1. **Pagamentos (`PaymentGateway`)**:
   - Métodos prioritários no Brasil: **Pix** (QR Code dinâmico + expiração + conciliação automática via webhook) e **Cartão de crédito** (tokenização no navegador — nunca trafegar PAN/CVV pelo servidor da Mundo Kito, mantendo escopo PCI reduzido).
   - Provedores compatíveis: Mercado Pago, Pagar.me, Asaas ou Stripe Brasil.
   - Regras obrigatórias: verificação criptográfica de assinatura em webhooks, idempotência por chave única e conciliação assíncrona.
2. **Frete e retirada (`ShippingProvider`)**:
   - Integração com agregadores brasileiros (Melhor Envio, Frenet ou Correios/Jadlog via adaptador) usando `weight_grams` e dimensões já existentes em `products`/`product_variants`.
   - Suporte nativo a **Retirada presencial** com agendamento e custo zero.
3. **Notificações (`NotificationProvider`)**:
   - E-mail transacional (Resend/Postmark/SES) e WhatsApp Business Cloud API para confirmação de pedido, atualização de produção e código de rastreio.
4. **Documentos fiscais (`FiscalProvider`)**:
   - Integração futura com emissor de NF-e/NFC-e (Focus NFe, eNotas ou Bling/Tiny via adaptador) acionada somente após pagamento confirmado (`paid`), sem acoplar o checkout à indisponibilidade temporária da SEFAZ.

---

## 4. Sequência recomendada de implantação futura

1. **Fase E1 — Pedidos a partir de orçamentos**: habilitar criação de `orders` a partir de uma `QuoteRequest` aprovada + link de pagamento Pix.
2. **Fase E2 — Fila de produção 3D**: ativar `printers`, `filament_spools` e `production_orders` para planejar capacidade diária antes de abrir vendas automáticas.
3. **Fase E3 — Carrinho e frete**: lançar `cartEnabled` + `shippingEnabled` apenas para produtos `ready` ou com `production_time` definido.
4. **Fase E4 — Checkout completo e área do cliente**: ativar `customerAccountsEnabled`, `paymentsEnabled`, `checkoutEnabled` e `ecommerceEnabled`, com acompanhamento em tempo real do status de impressão e entrega.
