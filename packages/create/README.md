# Create a Better Auth Flutterwave demo

Run on Node 22.22.2 or newer with `tar` available.

```sh
npm create better-auth-flutterwave@latest my-app -- --template tanstack
```

Choose `tanstack`, `nextjs`, or `hono`. TanStack Start is the default. Use a new destination
directory. After creation, open the new directory and follow its README to install with pnpm,
configure local environment variables, and start the demo.

## First publication

The release workflow attaches the versioned creator tarball to the same GitHub Release as the
starters. An npm maintainer must publish the first version from that tarball before npm allows
trusted publishing for the creator package.

Configure npm trusted publishing for `create-better-auth-flutterwave` with
`release-please.yml` and permission to publish. Set the GitHub repository variable
`NPM_CREATOR_TRUSTED_PUBLISHING` to `true` after configuring trust.
