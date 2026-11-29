# Putting the shop online

One shop is one small program with one data folder. Customers open `3d.yourdomain.com`. You open `3d-admin.yourdomain.com` and sign in with a password. Everything you change in the admin is on the customer website a few seconds later.

> Not yet tried on a real server in this package: the program itself, the login, the host rules and the container settings were run and tested on a development machine, but the Docker image and Caddy were not started here. Do the first install yourself with a test domain before you promise a client a date.

## What you need

- A Linux server that stays on: 1 GB RAM works, 2 GB is comfortable (photo shrinking and invoice drawing use some memory). Ubuntu 22.04 or 24.04 is fine. Ports 80 and 443 open.
- A domain and two names that both point to the server's IP (two `A` records): for example `3d.rafid0.com` and `3d-admin.rafid0.com`.
- Use **one-level** names (`3d-admin.rafid0.com`), not `3d.admin.rafid0.com`, so a free Cloudflare certificate covers them if you use Cloudflare.

## A. Server with Docker (recommended)

```bash
# once, on the server
curl -fsSL https://get.docker.com | sh
git clone https://github.com/YOUR-NAME/3d-shop.git shop && cd shop
cp .env.example .env
nano .env            # SITE_HOST, ADMIN_HOST, SITE_URL, ADMIN_PASSWORD
docker compose up -d --build
```

Open `https://3d-admin.yourdomain.com`, sign in, then change the password in **Settings** and remove `ADMIN_PASSWORD` from `.env` (the password is kept hashed in `data/auth.json`; the `.env` value is only used the first time).

The first start can take a minute while Caddy gets its free HTTPS certificates. If it does not, check that both names already point to the server (`dig +short 3d.yourdomain.com`).

### Update to a newer version

```bash
cd shop && git pull && docker compose up -d --build
```

Your `data/` folder is not touched.

### Back up and restore

Everything that matters is the `data/` folder next to `docker-compose.yml`: products, orders, buying costs, settings, the password hash and the photos.

```bash
# a backup (run it from cron every night, and copy the file off the server)
tar czf backup-$(date +%F).tar.gz data
```

Restore or move to another server: install as above, stop it (`docker compose down`), put the `data/` folder back, start again. The admin also has **Settings → Download data backup**, a single file with products, orders and settings (photos are in `data/images`, copy them too).

### Forgot the password

```bash
docker compose exec shop npm run set-password
```

## B. Free, from your own Windows PC (Cloudflare Tunnel)

Costs nothing, but the shop is online only while the PC is on and the two programs below are running. Good for trying things; not for a client's real shop.

**You need:** rafid0.com's DNS on Cloudflare (free plan, status Active), and Node.js (LTS) from https://nodejs.org.

1. **Get the program.** On GitHub open the repo, press **Code → Download ZIP**, and unzip it, for example to `C:\shop`.
2. **Tunnel.** In Cloudflare open **Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared**. Copy the Windows install command it shows, run it in an administrator Command Prompt (this installs `cloudflared` as a Windows service that starts with the PC). Then add two **public hostnames**, both with type `HTTP` and URL `127.0.0.1:3000`:
   - `3d.yourdomain.com`
   - `3d-admin.yourdomain.com`

   (Use `127.0.0.1`, not `localhost`, because the shop listens on IPv4 only.)
3. **Start the shop.** Double-click `start-live.bat`. The first time it creates `live-settings.bat` and opens it in Notepad: set the two names and the password, save, close, and double-click `start-live.bat` again. Keep the black window open.
4. **Open** `https://3d-admin.yourdomain.com`, sign in, then change the password in **Settings**. The customer website is at `https://3d.yourdomain.com`.

To update later: download the new ZIP, copy your old `data` folder and `live-settings.bat` into it, and start again.

If Cloudflare asks for a payment method when you open Zero Trust, the free plan is not charged; if you have no card, use the command-line tunnel (`cloudflared tunnel login`, `create`, `route dns`) instead. This route was not tried here.

### B2. The same thing, all from the terminal (Windows PowerShell)

Needs rafid0.com on Cloudflare (Active). No Zero Trust dashboard is used, so this route normally does not ask for a card.

```powershell
# 1. tools (once). winget installs one program per command. Close and reopen PowerShell afterwards.
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Cloudflare.cloudflared -e
# allow npm to run in PowerShell (answer Y if it asks)
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
cloudflared --version     # must print a version; if not, reopen PowerShell

# 2. the program
git clone https://github.com/muztubarafidhstu/3drafid.git C:\shop
cd C:\shop
npm ci --omit=dev

# 3. the tunnel (a browser opens once: sign in and pick rafid0.com)
cloudflared tunnel login
cloudflared tunnel create shop        # prints a TUNNEL-ID and the path of its .json credentials file
cloudflared tunnel route dns shop 3d.rafid0.com
cloudflared tunnel route dns shop 3d-admin.rafid0.com
notepad $env:USERPROFILE\.cloudflared\config.yml
```

Put this in `config.yml` (replace `YOU` and `TUNNEL-ID` with what `tunnel create` printed), save and close:

```yaml
tunnel: TUNNEL-ID
credentials-file: C:\Users\YOU\.cloudflared\TUNNEL-ID.json
ingress:
  - hostname: 3d.rafid0.com
    service: http://127.0.0.1:3000
  - hostname: 3d-admin.rafid0.com
    service: http://127.0.0.1:3000
  - service: http_status:404
```

Paste one command at a time. Then run the two programs, each in its own PowerShell window, and keep both open:

```powershell
# window 1: the tunnel
cloudflared tunnel run shop

# window 2: the shop (first time: it opens Notepad for your two names and password, then run it again)
cd C:\shop
.\start-live.bat
```

Update later: `cd C:\shop; git pull; npm ci --omit=dev`, then restart window 2. Your `data` folder and `live-settings.bat` are not touched by `git pull`. This route was not tried here.

**Prefer Command Prompt (cmd)?** It works too, and npm needs no policy change there. Differences from PowerShell: skip `Set-ExecutionPolicy`, use `cd /d C:\shop`, open the tunnel file with `notepad %USERPROFILE%\.cloudflared\config.yml`, and start the shop with `start-live.bat`. All other commands are the same. Do not paste lines that start with `#` into cmd.

## C. Server without Docker

```bash
npm ci --omit=dev
```

Run `node server.js` with the environment variables from `.env.example` plus `HOST=0.0.0.0`, `TRUST_PROXY=1`, `COOKIE_SECURE=1`, and keep it running with systemd or pm2. Put any HTTPS reverse proxy in front (Caddy, nginx) that passes the `Host` header through and sends both names to port 3000.

## Settings that matter

| Variable | Meaning |
|---|---|
| `SITE_HOST` | Name customers use. Anything that is not the admin name shows the shop. |
| `ADMIN_HOST` | Name of the admin. Requests for it from any other name are refused. |
| `SITE_URL` | Public address with `https://`, used for link previews and the sitemap. |
| `ADMIN_PASSWORD` | First password, only used if none is stored yet. 8+ characters. |
| `SHOP_TZ` | Time zone for "today" and the Summary. Default `Asia/Dhaka`. |
| `TRUST_PROXY=1` | Set when a proxy (Caddy, Cloudflare) is in front. The container sets it. |
| `COOKIE_SECURE=1` | Login cookie only over HTTPS. The container sets it. |
| `DATA_DIR`, `DIST_DIR` | Where the data and the built website live. The container uses `/data` and `/site`. |

## Safety notes

- Login has a rate limit: 5 free tries, then waits that double up to 15 minutes. The cookie is HttpOnly, SameSite=Strict and Secure on HTTPS.
- The admin only answers on `ADMIN_HOST`. Orders, buying costs, stock counts and customer details are never written into the customer website files; the automated tests scan every published file for them.
- bKash and bank details are shown to customers on purpose. Everything else stays private.
- One shop, one server, one data folder. Do not run two shops from the same data folder.
