# Config and Environment Variables

## Core principles

> Full docs at https://github.com/povio/resolve-config

A STAGE is a target deployment. Usually we name it as an abbreviation of the project name and the environment (e.g. `myapp-dev`).

### Environment variables

Environment may be defined using `.config/${process.env.STAGE}.config.yaml`, by default we do:

- `.config/${process.env.STAGE}.api.template.yaml` - persisted in git with `${env:VARIABLE_NAME}` syntax
- `.config/${process.env.STAGE}.api.resolved.yaml` - generated at boot
- `.config/${process.env.STAGE}.api.override.yaml` - manually created for local overrides

Locally, the `local` and `test` STAGE is used by default.

### Referencing environments

```yaml
section:
  fromEnv: ${env:VARIABLE_NAME}
  secret: ${arn:aws:ssm:::parameter/myapp/feature/flags}
```

```bash
# Resolve environment secrets as per `config`
pnpm resolv-config apply
```

## Programmatic usage

```typescript
import { resolveConfigSync, applyEnv, getString, getNumber } from "@povio/resolve-config";

// load the entire config
const env = resolveConfigSync({ module: "config", stage: process.env.STAGE, target: "resolved" });

// while you should validate the input above, you can also use helper functions 
applyEnv(env, "__");
const fromenv = getString(env, 'section.fromEnv')
```

