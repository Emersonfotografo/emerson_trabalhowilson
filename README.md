# FaceOrg

**FaceOrg** é um aplicativo web full-stack para organização de fotos com
reconhecimento facial, 100% em português. Os usuários podem cadastrar-se,
fazer upload de fotos, deixar que a IA agrupe automaticamente os rostos
semelhantes e ainda organizar manualmente as fotos em pastas.

## Stack
- **Backend**: FastAPI + MongoDB (Motor) + JWT + bcrypt
- **Frontend**: React + Tailwind + Shadcn/UI
- **Reconhecimento facial**: [face-api.js](https://github.com/justadudewhohacks/face-api.js)
  executado no navegador do usuário (128-dim descriptors)

## Recursos
- Registro/login com e-mail, senha, CPF (validado com dígitos verificadores)
  e telefone
- Proteção bruta-força (bloqueio após 5 tentativas falhas por 15 min)
- Upload múltiplo de fotos (drag & drop)
- Detecção e extração de descritores faciais no próprio navegador
- Clusterização online por distância euclidiana (limiar 0,55)
- Gerenciamento de pastas (criar, renomear, excluir, mover fotos)
- Renomeação de pessoas (clusters)
- Painel de estatísticas
- Admin automático (seed) na primeira inicialização

## Estrutura
```
/app
├── backend/
│   ├── server.py          # API FastAPI (auth, photos, folders, clusters, stats)
│   ├── requirements.txt
│   └── .env               # MONGO_URL, DB_NAME, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
└── frontend/
    ├── src/
    │   ├── App.js
    │   ├── lib/           # api client, face-api helpers, máscaras CPF/telefone
    │   ├── contexts/      # AuthContext
    │   ├── components/    # DashboardLayout, ProtectedRoute + shadcn/ui
    │   └── pages/         # LandingPage, Login, Register, Dashboard, Photos, Faces, Folders, Settings
    ├── package.json
    └── tailwind.config.js
```

## Instalação & execução local
O ambiente já vem configurado com supervisor, MongoDB, yarn e pip.
- **Backend**: `cd /app/backend && pip install -r requirements.txt`
- **Frontend**: `cd /app/frontend && yarn install`
- Reinicie os serviços: `sudo supervisorctl restart backend frontend`

Endpoints importantes:
- Front: `REACT_APP_BACKEND_URL` (veja `frontend/.env`)
- API: `{REACT_APP_BACKEND_URL}/api`

## Admin padrão
- `admin@faceorg.com` / `Admin@123` (alterável via env vars `ADMIN_EMAIL`,
  `ADMIN_PASSWORD`)

## Principais endpoints
Veja `/app/memory/test_credentials.md` para a lista completa.

## Segurança
- Senhas hasheadas com **bcrypt**
- Sessão via JWT (HS256, 24h)
- Validação de CPF no backend e no frontend
- Índices únicos em `email` e `cpf`
- Detecção facial **no cliente** — descritores numéricos são enviados, mas
  o processamento da imagem com IA acontece no navegador

## Licença
MIT
