# Deploy Moku

Moku needs one Linux server that stays on, because agents run as programs on it and its data is files. Serverless hosts such as Vercel will not work.

You need Ubuntu or Debian with 2 GB of memory or more, Node 24, git, `gh` and a ChatGPT plan.

## 1. Set up the server

As root:

```bash
adduser --disabled-password --gecos "" moku
apt-get update && apt-get install -y git gh gpg curl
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

As root. The invite code lets people create an account, and everyone with an account can use your ChatGPT plan.

```bash
install -m 600 /dev/null /etc/moku-web.env
echo "MOKU_INVITE_CODE=$(openssl rand -hex 12)" > /etc/moku-web.env
cat /etc/moku-web.env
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

Open Moku and create your account with the invite code. To take no more accounts, remove the code from `/etc/moku-web.env` and restart `moku-web`.

Forgot your password? As `moku`, run `pnpm reset-password you@example.com` in `~/moku`.

## 3. Connect ChatGPT

Open Plans and press Connect, then enter the code on the ChatGPT page. If ChatGPT refuses it, turn on device code sign-in in ChatGPT's security settings. The sign-in stays on the server in `.data/tirion`.

## 4. Run a night

Add your project in the app and check its crew. Then, as root, write `/etc/moku.env` with mode 600 and the night engine variables from `.env.example`:

```bash
cp /home/moku/moku/deploy/moku.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now moku
journalctl -u moku -f
```

After a crash the engine continues where it stopped. If it exits with code 3, it stays off until you have looked at the log. `pnpm night:report` writes the morning report.

## Update and back up

```bash
cd ~/moku && git pull && pnpm install --frozen-lockfile && pnpm build   # as moku
systemctl restart moku-web                                             # as root
```

Back up `.data` and `state`. `.data` holds your ChatGPT sign-in and the accounts, so keep the copy private.
