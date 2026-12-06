# hypermedia-quarkus-browser-hono

A Hypermedia-Driven Application demo: Quarkus + htmx 4, with the **hono/html templates rendered
in the browser**. `/uiroute/*` endpoints are a plain JSON API returning a `{ route, vm }` envelope; a
small htmx 4 extension (`hono`, bundled by esbuild into `hx-hono.js`) intercepts each response and
runs the matching template client-side to produce the fragment htmx swaps in. First paint is a static
`index.html` shell that bootstraps itself with `hx-trigger="load"`, on plain JDK 21.

See `architecture.md` and `development.md` for details.

> **This repo is a demo.** The rules and background for this approach now live in
> [svene/2026-12-06_tta](https://github.com/svene/2026-12-06_tta):
> [HTTP with JSON view models](https://github.com/svene/2026-12-06_tta/blob/main/docs/technologies/http-json-vm/README.md) (the `{route, vm}` wire, [with Quarkus](https://github.com/svene/2026-12-06_tta/blob/main/docs/technologies/http-json-vm/quarkus.md)),
> [htmx + Hono](https://github.com/svene/2026-12-06_tta/blob/main/docs/techniques/htmx-hono/README.md) (the browser side) and
> [End-to-end testing](https://github.com/svene/2026-12-06_tta/blob/main/docs/techniques/e2e-testing/README.md). This repo stays as the person-list demo, an illustration of them.

This project uses Quarkus, the Supersonic Subatomic Java Framework.

If you want to learn more about Quarkus, please visit its website: <https://quarkus.io/>.

## Running the application in dev mode

You can run your application in dev mode that enables live coding using:

```shell script
./mvnw quarkus:dev
```

> **_NOTE:_**  Quarkus now ships with a Dev UI, which is available in dev mode only at <http://localhost:8080/q/dev/>.

## Packaging and running the application

The application can be packaged using:

```shell script
./mvnw package
```

It produces the `quarkus-run.jar` file in the `target/quarkus-app/` directory.
Be aware that it’s not an _über-jar_ as the dependencies are copied into the `target/quarkus-app/lib/` directory.

The application is now runnable using `java -jar target/quarkus-app/quarkus-run.jar`.

If you want to build an _über-jar_, execute the following command:

```shell script
./mvnw package -Dquarkus.package.jar.type=uber-jar
```

The application, packaged as an _über-jar_, is now runnable using `java -jar target/*-runner.jar`.

## Creating a native executable

You can create a native executable using:

```shell script
./mvnw package -Dnative
```

Or, if you don't have GraalVM installed, you can run the native executable build in a container using:

```shell script
./mvnw package -Dnative -Dquarkus.native.container-build=true
```

You can then execute your native executable with: `./target/code-with-quarkus-1.0.0-SNAPSHOT-runner`

If you want to learn more about building native executables, please consult <https://quarkus.io/guides/maven-tooling>.

## Provided Code

### REST

Easily start your REST Web Services

[Related guide section...](https://quarkus.io/guides/getting-started-reactive#reactive-jax-rs-resources)
