# Deploy Moku

Moku needs one Linux server that stays on, because agents run as programs on it and its data is files and a small PostgreSQL database. Serverless hosts such as Vercel will not work.

You need Ubuntu or Debian with 4 GB of memory or more, because SonarQube's scanner runs on the server, Node 24, git, `gh` and a ChatGPT plan.

## 1. Set up the server

As root:

```bash
adduser --disabled-password --gecos "" moku
apt-get update && apt-get install -y git gh gpg curl postgresql
sudo -u postgres createuser moku
sudo -u postgres createdb -O moku moku
npm install -g pnpm@11
```

As `moku` (`su - moku`):

```bash
curl -fsSL https://raw.githubusercontent.com/tirioncode/tirion/main/install.sh | sh -s -- --no-app --version 0.6.0
git clone https://github.com/omraval18/moku.git ~/moku && cd ~/moku
pnpm install --frozen-lockfile
pnpm build
```

## 2. Start the web app

As `moku`, in `~/moku`. The invite code lets people create an account, and everyone with an account can use your connected plans.

```bash
(umask 077; cat > .env.local <<EOF
DATABASE_URL=postgresql:///moku?host=/var/run/postgresql
BETTER_AUTH_SECRET=$(openssl rand -base64 32)
BETTER_AUTH_URL=http://localhost:3000
MOKU_INVITE_CODE=$(openssl rand -hex 12)
EOF
)
pnpm db:migrate
grep INVITE .env.local
```

The database needs no password: PostgreSQL lets the system user `moku` in. With your own domain, set `BETTER_AUTH_URL` to its `https://` address, or logging in is refused.

As root:

```bash
cp /home/moku/moku/deploy/moku-web.service /etc/systemd/system/
systemctl enable --now moku-web
```

The app listens on the server itself only. Reach it in one of two ways:

- **SSH tunnel:** run `ssh -L 3000:localhost:3000 you@server` on your computer and open http://localhost:3000.
- **Your own domain:** install [Caddy](https://caddyserver.com) and put this in `/etc/caddy/Caddyfile`. Never open Moku without HTTPS, or your password travels in the clear.

  ```
  moku.example.com {
    reverse_proxy 127.0.0.1:3000
  }
  ```

Open Moku and create your account with the invite code. To take no more accounts, remove the code from `~/moku/.env.local` and restart `moku-web`.

Forgot your password? As `moku`, run `pnpm reset-password you@example.com` in `~/moku`.

## 3. Connect ChatGPT

Open Plans and press Connect, then enter the code on the ChatGPT page. If ChatGPT refuses it, turn on device code sign-in in ChatGPT's security settings. The sign-in stays on the server in `.data/tirion`.

Optional, for testing other models in conversations: `apt install bubblewrap`, install [Grok Build](https://docs.grok.com/build/overview) as `moku`, and connect Cursor and Grok under Plans. This has not been tried on Linux yet.

## 4. Run a night

Connect GitHub and SonarQube Cloud in Settings, or set `MOKU_SONAR_TOKEN` in both `.env.local` and `/etc/moku.env` to scan everything with your account. Then add your project and check its crew. Then, as root, write `/etc/moku.env` with mode 600 and the night engine variables from `.env.example`. Copy the `DATABASE_URL` line from `.env.local` into it as well, or the app cannot tell you when a pull request is ready:

```bash
cp /home/moku/moku/deploy/moku.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now moku
journalctl -u moku -f
```

After a crash the engine continues where it stopped. If it exits with code 3, it stays off until you have looked at the log. `pnpm night:report` writes the morning report.

## Update and back up

```bash
cd ~/moku && git pull && pnpm install --frozen-lockfile && pnpm db:migrate && pnpm build   # as moku
systemctl restart moku-web   # as root
```

Back up `.data`, `state`, `.env.local` and the accounts (`pg_dump moku > moku.sql`, as `moku`). They hold your sign-ins and secrets, so keep the copies private.
