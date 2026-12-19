import { LegalLayout, Section } from "../components/LegalLayout";

export function TermsPage() {
  return (
    <LegalLayout
      title="Termos de Uso"
      intro="Ao usar o PulsePost, você concorda com estas regras. Leia também a Política de Privacidade."
    >
      <Section title="1. O que é o PulsePost">
        <p>
          Publique vídeos no YouTube, no Instagram (Reels) e no TikTok ou
          imagens no Pinterest pelas APIs oficiais. No modo manual, você conclui
          a postagem na própria rede. Agendar uma ação manual cria um lembrete
          no Histórico, não um envio automático.
        </p>
      </Section>

      <Section title="2. Acesso e conta">
        <p>
          Você entra pelo Grok Build. O PulsePost não oferece cadastro com
          e-mail e senha nesta versão. Você é responsável por proteger sua
          sessão e por tudo que for publicado a partir dela.
        </p>
      </Section>

      <Section title="3. Contas das redes">
        <p>
          Para publicar diretamente, você autoriza o PulsePost nos sites das
          redes. Só conecte contas que você possui ou administra e nas quais tem
          permissão para publicar. Você pode desconectá-las a qualquer momento e
          revogar o acesso nas configurações de cada rede. Agendamentos de uma
          conta desconectada ou alterada não são enviados.
        </p>
      </Section>

      <Section title="4. Seu conteúdo">
        <p>
          O conteúdo continua sendo seu. Você declara ter os direitos
          necessários sobre vídeo, música, imagens e textos, e respeitar a lei,
          os direitos de terceiros e as regras do YouTube, da Meta, do Pinterest
          e do TikTok. O PulsePost só armazena e transmite o conteúdo para
          executar a publicação que você pediu, e não o revisa antes do envio.
        </p>
      </Section>

      <Section title="5. Uso permitido">
        <p>É proibido usar o PulsePost para:</p>
        <ul>
          <li>
            publicar conteúdo ilegal, enganoso, abusivo ou que viole direitos;
          </li>
          <li>enviar spam ou automatizar publicações em massa;</li>
          <li>burlar limites, revisões ou restrições das redes;</li>
          <li>
            tentar acessar dados de outros usuários ou comprometer o serviço.
          </li>
        </ul>
      </Section>

      <Section title="6. Limites do serviço">
        <ul>
          <li>
            Vídeos MP4 ou MOV de até 64 MiB ou imagens JPG ou PNG de até 10 MiB.
            Até 12 arquivos em espera.
          </li>
          <li>Agendamento para os próximos 30 dias.</li>
          <li>
            O processamento da fila ocorre enquanto o app está aberto. Se a aba
            for suspensa, a publicação pode atrasar até a próxima abertura.
          </li>
          <li>
            Arquivos expiram e são apagados conforme descrito na Política de
            Privacidade. Guarde sempre o arquivo original.
          </li>
          <li>
            Envios interrompidos com resultado incerto não são repetidos
            automaticamente, para evitar publicação duplicada. Confira a conta
            na rede.
          </li>
        </ul>
      </Section>

      <Section title="7. Dependência das redes">
        <p>
          O PulsePost depende de APIs, aprovações e cotas de Google, Meta,
          Pinterest e TikTok, que podem mudar, limitar ou suspender recursos.
          Por exemplo, o YouTube pode manter vídeos como privados em apps não
          auditados, e o TikTok pode não liberar a publicação direta, caso em
          que o app mostra orientações para concluir manualmente. Não
          controlamos essas decisões nem garantimos que cada publicação seja
          aceita.
        </p>
      </Section>

      <Section title="8. Disponibilidade e responsabilidade">
        <p>
          O serviço é oferecido no estado em que se encontra, sem garantia de
          funcionamento contínuo ou livre de erros. Na medida permitida pela
          lei, o responsável não responde por lucros cessantes, perda de
          audiência, indisponibilidade das redes, conteúdo publicado por você ou
          perdas decorrentes de falhas fora do seu controle. Isso não afeta
          direitos que a lei brasileira garante e não podem ser afastados.
        </p>
      </Section>

      <Section title="9. Suspensão">
        <p>
          Podemos suspender o acesso de quem violar estes termos ou colocar o
          serviço ou terceiros em risco. Você pode parar de usar o app quando
          quiser, desconectando suas contas.
        </p>
      </Section>

      <Section title="10. Mudanças e lei aplicável">
        <p>
          Podemos atualizar estes termos; a data no topo mostra a última revisão
          e o uso continuado indica concordância. Estes termos seguem a lei
          brasileira. Dúvidas ou solicitações devem ser enviadas ao responsável
          pelo app.
        </p>
      </Section>
    </LegalLayout>
  );
}
