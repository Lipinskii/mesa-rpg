export function nomeDaPessoa(perfil: { name?: string; email?: string }): string {
  const nome = perfil.name?.trim();
  const inicioDoEmail = perfil.email?.split("@")[0];
  return nome || inicioDoEmail || "Jogador";
}