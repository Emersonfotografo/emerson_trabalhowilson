# FaceOrg — Product Requirements Document

## Original Problem
Aplicação full-stack em Python que utiliza reconhecimento facial para classificar e organizar imagens por pessoa. Deve incluir gerenciamento de usuários (nome, CPF, e-mail, telefone), login seguro, upload de fotos, pastas organizadas, documentação e boas práticas de segurança.

## Stack
- Backend: FastAPI + Motor (MongoDB) + bcrypt + PyJWT
- Frontend: React + Tailwind + Shadcn/UI + face-api.js
- DB: MongoDB (collections: users, photos, folders, clusters, login_attempts)
- Reconhecimento facial: client-side, descritores 128-d enviados ao backend

## Personas
- Usuário final brasileiro que quer organizar álbum pessoal por pessoa.
- Administrador que gerencia a plataforma.

## Core Requirements (static)
1. Cadastro/login com CPF validado (dígitos verificadores), telefone, e-mail, senha.
2. Armazenamento seguro de senha (bcrypt) e JWT para sessão.
3. Upload múltiplo de fotos com drag & drop.
4. Detecção facial 128-d no navegador (face-api.js).
5. Agrupamento automático de rostos por distância euclidiana (<0,55).
6. CRUD de pastas manuais e atribuição de fotos.
7. Renomear grupos de pessoas (clusters).
8. Painel de estatísticas e página de perfil.
9. Proteção bruta-força (5 tentativas → 15 min bloqueio).
10. Interface 100% em português (BR).

## Implementado (2026-04-27)
- Backend: auth (register/login/me/logout), folders CRUD, photos CRUD + cluster assignment, clusters list/rename, stats, admin seed, índices únicos (email, cpf), brute-force, CPF check-digit validator.
- Frontend: LandingPage (Swiss high-contrast, PT-BR), Login, Register (máscaras CPF/Phone), DashboardLayout (sidebar + mobile nav), Dashboard/Resumo, Fotos (dropzone + gallery + detail dialog + face overlays + folder assign), Rostos (cluster cards com face crop + renomear), Pastas (CRUD + view photos), Configurações (perfil completo).
- Docs: README.md, /app/memory/test_credentials.md, /app/auth_testing.md.
- Testing: backend 9/9 PASS, frontend PASS (testing_agent_v3 iteration 1).

## Backlog
### P0
- _(concluído)_

### P1
- Recuperação de senha (forgot/reset) por e-mail.
- Edição de perfil (nome, telefone, senha).
- Drag & drop de fotos direto para pastas.

### P2
- Compartilhamento de pastas via link.
- Exportação de todas as fotos de uma pessoa (ZIP).
- Suporte a múltiplos idiomas.
- Upload paralelo (atualmente é sequencial para não sobrecarregar CPU do cliente).

## Next Tasks
- Implementar P1 sob demanda do usuário.
