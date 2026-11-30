# Felipe Imports — catálogo + painel

Site de catálogo da loja (celulares importados e acessórios) com venda pelo WhatsApp, e painel da loja.

```
npm install
npm run dev        # http://localhost:3000
```

## Site
- `/` início: destaques, mais procurados, seminovos, categorias
- `/catalogo` busca + filtros (categoria, condição, marca, memória, preço, pronta entrega) e ordenação
- `/produto/[slug]` página do produto; o botão abre o WhatsApp com modelo, preço e link já escritos
- Registra visitas, produtos vistos, pesquisas (inclusive sem resultado) e cliques no WhatsApp

## Painel (`/painel`)
- **Visão geral**: visitantes, cliques no WhatsApp, conversão, vendas, lucro, estoque, alertas
- **Produtos**: cadastro completo (fotos, ficha técnica, preço cartão/Pix, custo, margem), +/- estoque, ocultar, destacar, duplicar
- **Estoque**: dinheiro parado por faixa de dias, lista dos mais tempo parados com sugestão, giro e reposição, registrar venda/entrada, histórico
- **Acessos e buscas**: mais acessados, conversão por produto, termos mais pesquisados e os sem resultado, categorias, origem dos cliques
- **Configurações**: número e mensagens do WhatsApp, dados da loja, dias para considerar "parado"

## Estado atual
Protótipo: os dados ficam no `localStorage` do navegador, começando com um catálogo de exemplo e 60 dias de acessos simulados.
Para ir ao ar de verdade: Supabase (`supabase/schema.sql`), login da equipe no painel e fotos no Storage.
