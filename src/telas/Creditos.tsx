import { Link } from 'react-router'

function Creditos() {
  return (
    <>
      <Link to="/">Voltar para o início</Link>
      <h1>Créditos</h1>
      <p lang="en">
        This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by
        Wizards of the Coast LLC and available at{' '}
        <a href="https://dnd.wizards.com/resources/systems-reference-document">
          https://dnd.wizards.com/resources/systems-reference-document
        </a>
        . The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License
        available at{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/legalcode">
          https://creativecommons.org/licenses/by/4.0/legalcode
        </a>
        .
      </p>
      <p className="suave">
        Neste app, esse material foi traduzido, resumido e adaptado. A licença pede que o texto
        acima apareça em inglês, exatamente assim.
      </p>
    </>
  )
}

export default Creditos
