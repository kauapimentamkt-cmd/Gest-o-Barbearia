# Agendamento online · Gestão de Barbearia

Página pública que o cliente abre pelo link da barbearia (`/nome-da-barbearia`): vê serviços e preços, escolhe barbeiro, dia e horário livre, informa nome e WhatsApp e confirma. Em **Meus horários** ele vê e cancela os próprios agendamentos.

O painel da barbearia e o banco de dados ficam no repositório **PainelGestaoBarbearia**.

## Rodar no computador

```bash
npm install
cp .env.example .env
npm run dev -- --port 5174   # http://localhost:5174/seu-link
```

## No ar (GitHub Pages)

https://kauapimentamkt-cmd.github.io/Gest-o-Barbearia/seu-link

Cada envio para a branch `main` publica sozinho pelo GitHub Actions (`.github/workflows/deploy.yml`).

## Publicar no Netlify (opcional)

- Build: `npm run build` · Pasta: `dist`
- Variáveis: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Depois de publicar, coloque o endereço deste site em `VITE_CLIENT_URL` no painel.

## Segurança

Esta página usa só a chave pública do Supabase. Ela não consegue ler clientes nem agendamentos de ninguém: horários livres, agendamento e cancelamento passam por funções do banco que calculam preço e disponibilidade no servidor.
