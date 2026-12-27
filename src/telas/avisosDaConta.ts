import { mensagemDeErro } from '../erros'

type Recusa = {
  error: string
  retryAfterMs?: number
  minimumLength?: number
  maximumLength?: number
  cause?: unknown
}

function espera(ms: number): string {
  const segundos = Math.max(1, Math.ceil(ms / 1000))
  return segundos === 1 ? '1 segundo' : `${segundos} segundos`
}

/** Por que a entrada, com a senha que a pessoa já tem, foi recusada. */
export function avisoDeEntrada(recusa: Recusa): string {
  switch (recusa.error) {
    case 'USER_NOT_FOUND':
      return 'Não existe conta com esse usuário. Confira como você escreveu, ou crie uma conta.'
    case 'RATE_LIMITED':
      return `Muitas tentativas seguidas. Espere ${espera(recusa.retryAfterMs ?? 60_000)} e tente de novo.`
    case 'OTHER_ERROR':
      return mensagemDeErro(recusa.cause)
    default:
      return 'A senha não confere.'
  }
}

/** Por que o usuário ou a senha nova foram recusados. */
export function avisoDeSenhaNova(recusa: Recusa): string {
  switch (recusa.error) {
    case 'USERNAME_TAKEN':
      return 'Esse usuário já existe. Escolha outro ou, se for seu, toque em “Já tenho conta”.'
    case 'USERNAME_TOO_SHORT':
    case 'USERNAME_TOO_LONG':
    case 'USERNAME_HAS_INVALID_CHARACTERS':
    case 'USERNAME_HAS_SURROUNDING_WHITESPACE':
      return 'Esse usuário não serve. Use de 3 a 30 letras ou números.'
    case 'PASSWORD_TOO_SHORT':
      return `A senha precisa ter pelo menos ${recusa.minimumLength} caracteres.`
    case 'PASSWORD_TOO_LONG':
      return `A senha pode ter no máximo ${recusa.maximumLength} caracteres.`
    case 'PASSWORD_HAS_SURROUNDING_WHITESPACE':
      return 'A senha não pode começar nem terminar com espaço.'
    case 'PASSWORD_TOO_COMMON':
      return 'Essa senha é muito usada e fácil de adivinhar. Escolha outra.'
    case 'MESMA_SENHA':
      return 'A senha nova precisa ser diferente da atual.'
    default:
      return mensagemDeErro(recusa.cause)
  }
}
