# Déploiement SenRDV (Docker)

## Prérequis
- Docker + Docker Compose installés

## Lancer la stack
Depuis la racine du projet :

```bash
docker compose up -d --build
```

## Services
- Front web: `http://localhost:8090`
- API REST (via front/proxy): `http://localhost:8090/api/v1/health`
- API GraphQL (via front/proxy): `http://localhost:8090/graphql`
- Swagger (via front/proxy): `http://localhost:8090/docs/`

## Arrêter la stack
```bash
docker compose down
```

## Arrêter + supprimer les données Postgres
```bash
docker compose down -v
```
