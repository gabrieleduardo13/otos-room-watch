import { createFileRoute, redirect } from "@tanstack/react-router";

// O sistema funciona sem login; links antigos da tela de entrada voltam para a página inicial.
export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
