# Deploying Abkhas

The whole server (site, API, assistants, recommender) is one Docker container, built from the `Dockerfile` in the repo root. It was built and tested locally on 9 Dec 2026: the image is about 3.4 GB and the running server uses about 1.1 GB of memory. **Pick a plan with at least 2 GB of RAM.** Free 512 MB plans (Render free, Koyeb free) will not start it.

## What is running now: Azure Container Apps
Live at https://abkhas.calmtree-e9c09d60.germanywestcentral.azurecontainerapps.io/ (Azure for Students, region `germanywestcentral`, resource group `abkhas-rg`, app `abkhas`, 1 vCPU / 2 GiB, one replica always on).

Azure for Students does not allow building images inside Azure (ACR Tasks), so the image is built locally and pushed:
```
docker build -t abkhas .
az acr login -n caa6c65a5c2eacr
docker tag abkhas caa6c65a5c2eacr.azurecr.io/abkhas:v2
docker push caa6c65a5c2eacr.azurecr.io/abkhas:v2
az containerapp update -n abkhas -g abkhas-rg --image caa6c65a5c2eacr.azurecr.io/abkhas:v2
```
`OPENROUTER_API_KEY` is stored as the app secret `openrouter`, and `SUPABASE_ANON_KEY` as `sbanon`. `SUPABASE_URL` points to the team's Supabase project. `DATABASE_URL` is not set: signup still works, because Supabase itself refuses an email that is already registered. After the exhibition, let it sleep when nobody visits to save credit:
```
az containerapp update -n abkhas -g abkhas-rg --min-replicas 0
```

## Option A: Railway (simplest)
1. Push the latest code to GitHub.
2. On railway.app: **New Project → Deploy from GitHub repo →** pick `Abkhas-Capstone`. Railway finds the `Dockerfile` and builds it (the first build takes about 10 minutes).
3. Open the service → **Variables**, and add the values from the table below.
4. **Settings → Networking → Generate Domain.** That is the live link.
5. Open `https://<your-domain>/api/health` and wait for `"assistant": "ready"`.

## Option B: Hugging Face Space (free, 16 GB RAM)
1. On huggingface.co: **New Space →** SDK **Docker**, hardware **CPU basic**.
2. Upload the repo files to the Space (or push them with git). The Space's own `README.md` must keep the short block Hugging Face creates at its top (`sdk: docker`). Keep that file and do not replace it with the project README.
3. **Settings → Variables and secrets:** add `OPENROUTER_API_KEY` and `DATABASE_URL` as **secrets**, and the rest as variables.
4. The container already listens on port 7860, which is what Spaces expect.
5. Free Spaces sleep after 48 hours without visitors. Open the link a few minutes before the demo.

## Variables to set on the host
| Name | Value |
|---|---|
| `OPENROUTER_API_KEY` | your OpenRouter key (secret) |
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon / publishable key (never the service role key) |
| `DATABASE_URL` | Supabase → Connect → **Session pooler** connection string (secret). Use the pooler, not the direct connection: the direct one needs IPv6, which many hosts do not have |
| `ABKHAS_EXHIBITION` | `1` on the exhibition day |
| `ASSISTANT_PARALLEL` | `5` (more visitors answered at once; the default is 3) |

## Supabase checklist before the exhibition
These are dashboard settings. They are not in the code, so check them by hand:

1. **The project is active.** Free projects pause after a week without activity. Open the dashboard and make sure it is not paused.
2. **Signup emails.** Supabase's built-in email sender allows only a few emails an hour. With many visitors signing up, confirmation emails will stop arriving. For the exhibition, either turn off **Authentication → Providers → Email → Confirm email**, or set up your own SMTP under **Authentication → Emails → SMTP Settings**.
3. **Rate limits.** Visitors on the same Wi-Fi share one IP address. Check **Authentication → Rate Limits**, and raise the sign-up and sign-in limits if they are low.
4. **Site URL.** Under **Authentication → URL Configuration**, set the Site URL to the live link and add `https://<your-domain>/reset-password.html` to the Redirect URLs, so password reset emails open the live site.
5. **Tables.** Make sure files `001` to `012` in `supabase/` have all been run (SQL Editor).
6. **Backup.** The free plan has no downloadable backups. Before the event, take one yourself:
   ```
   pg_dump "<session pooler connection string>" --no-owner -f abkhas_backup.sql
   ```

## On the day
- With `ABKHAS_EXHIBITION=1`, assistant conversations stay in server memory. The assistant does not touch the database, so visitors' questions put no load on Supabase.
- If the database stops responding, the assistant still answers (it only loses the conversation memory), and the rest of the site keeps working.
- If OpenRouter is down, the assistants reply that the service is unavailable, and every other page keeps working.
- Backup plan: run it on the laptop with `ABKHAS_EXHIBITION=1` (see the README).
