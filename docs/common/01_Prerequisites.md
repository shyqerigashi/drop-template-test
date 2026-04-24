# Development Setup

## macOS Prerequisites

1. Brew https://brew.sh/

2. Docker

```docker
brew install docker
```

3. ASDF https://asdf-vm.com/guide/getting-started.html

```bash
brew install asdf
```

Enable .nvmrc support, more info [here](https://asdf-vm.com/guide/getting-started-legacy.html#using-existing-tool-version-files)

```bash
grep -qF 'legacy_version_file' ~/.asdfrc || echo 'legacy_version_file = yes' >> ~/.asdfrc
```

2. Install **Node.js** specified within `.nvmrc`

```bash
asdf plugin add nodejs && asdf install
```

3. Install **pnpm** with corepack

```bash
corepack enable && corepack prepare pnpm@latest --activate && asdf reshim nodejs
```


## Windows Prerequisites

1. Git Bash https://git-scm.com/downloads/win

```shell
winget install --id Git.Git -e --source winget
```

You can run git bash from the start menu, or from VS Code.

2. Setup bash ssh key

```shell
ssh-keygen -t ed25519 -C "name.surname@povio.com"
```

You can add the key to your github account
```shell
cat ~/.ssh/id_ed25519.pub
```

3. Docker Desktop https://www.docker.com/products/docker-desktop

```shell
winget install -e --id Docker.DockerDesktop
```

4. Nvm For Windows https://github.com/coreybutler/nvm-windows

```shell
winget install -e --id CoreyButler.NVMforWindows
```

5. Install Node.js

> Note, if you get an nvm does not exist error, you need to disable `Terminal>Integrated>Env: Enable Persistent Sessions`

```shell
nvm install `cat .nvmrc`
nvm use `cat .nvmrc`
```

```shell
npm install -g pnpm
```
