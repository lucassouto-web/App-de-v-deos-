import { LegalLayout, Section } from "../components/LegalLayout";

export function PrivacyPage() {
  return (
    <LegalLayout
      title="Política de Privacidade"
      intro="Explicamos quais dados o PulsePost usa para publicar seus vídeos no YouTube, Instagram e TikTok, por quanto tempo os guarda e como você pode controlá-los."
    >
      <Section title="1. Quem somos">
        <p>
          O PulsePost é um aplicativo privado de publicação de vídeos em várias
          redes. O responsável pelo tratamento é quem opera esta instância do
          app. Para dúvidas ou pedidos sobre seus dados, fale com essa pessoa
          ou equipe pelo mesmo canal em que você recebeu acesso ao PulsePost.
        </p>
      </Section>

      <Section title="2. Dados que tratamos">
        <ul>
          <li>
            <strong>Identidade do app:</strong> nome, e-mail e um identificador
            interno, fornecidos pelo Grok Build quando você entra. O PulsePost
            não recebe nem guarda senha.
          </li>
          <li>
            <strong>Autorizações das redes (OAuth):</strong> tokens de acesso e
            de renovação, nome do perfil ou canal e identificadores da conta.
          </li>
          <li>
            <strong>Vídeos:</strong> o arquivo MP4 ou MOV que você envia, seu
            nome original, tipo e tamanho.
          </li>
          <li>
            <strong>Publicações:</strong> título, legenda, redes escolhidas,
            horário agendado, opções de privacidade, status por rede e
            mensagens de erro ou orientação manual.
          </li>
        </ul>
        <p>
          Não usamos cookies de publicidade nem ferramentas de análise de
          terceiros. A página carrega as fontes Manrope e Syne do Google Fonts,
          o que pode expor seu endereço IP ao Google.
        </p>
      </Section>

      <Section title="3. Para que usamos">
        <p>
          Apenas para executar o que você pede: identificar você no app,
          conectar suas contas, guardar o vídeo até o envio, publicar no
          horário escolhido e mostrar o resultado no Histórico. Não vendemos
          dados, não fazemos perfis de publicidade e não usamos seus vídeos
          para outros fins.
        </p>
      </Section>

      <Section title="4. Login nas redes e tokens">
        <p>
          O login acontece nos sites oficiais do Google, da Meta e do TikTok.
          Você nunca digita a senha dessas redes no PulsePost. Pedimos somente
          as permissões necessárias:
        </p>
        <ul>
          <li>
            <strong>YouTube:</strong> enviar vídeos (<code>youtube.upload</code>
            ) e ler o canal (<code>youtube.readonly</code>).
          </li>
          <li>
            <strong>Instagram (Meta):</strong> <code>instagram_basic</code>,{" "}
            <code>instagram_content_publish</code>,{" "}
            <code>pages_show_list</code> e <code>pages_read_engagement</code>,
            para publicar Reels na conta profissional ligada à Página escolhida.
          </li>
          <li>
            <strong>TikTok:</strong> <code>user.info.basic</code> e{" "}
            <code>video.publish</code>.
          </li>
        </ul>
        <p>
          Os tokens ficam no banco de dados do app, cifrados com AES-256-GCM.
          A chave é derivada do segredo do aplicativo de cada rede e do seu
          identificador, e nunca é enviada ao navegador. Usamos os tokens
          somente no servidor, para publicar e renovar o acesso. Cada
          autorização é válida só para a sua conta no PulsePost.
        </p>
        <p>
          Ao tocar em <strong>Desconectar</strong> em Contas, apagamos a
          autorização guardada. Isso não revoga o acesso no provedor: para
          encerrá-lo por completo, remova também o PulsePost nas configurações
          de segurança do Google, da Meta ou do TikTok.
        </p>
      </Section>

      <Section title="5. Fila de publicação">
        <p>
          Cada publicação vira um item na fila com seu vídeo, texto e destinos.
          O envio é processado enquanto o PulsePost está aberto no seu
          navegador; se a aba for suspensa, o envio ocorre na próxima abertura,
          possivelmente depois do horário previsto. Você pode cancelar itens
          ainda não iniciados; o cancelamento apaga o item e o vídeo.
        </p>
      </Section>

      <Section title="6. Por quanto tempo guardamos">
        <ul>
          <li>
            <strong>Vídeo enviado e não publicado:</strong> expira em 24 horas.
          </li>
          <li>
            <strong>Vídeo na fila:</strong> é apagado quando o processamento
            termina, com sucesso ou erro, ou quando você cancela. Se algo
            impedir o processamento, expira 7 dias após o horário previsto. A
            limpeza de arquivos vencidos ocorre na próxima execução da fila ou
            no próximo envio.
          </li>
          <li>
            <strong>Histórico:</strong> título, legenda e status de cada
            publicação permanecem no app, e as 100 mais recentes aparecem na
            tela. Ainda não há exclusão automática nem botão para apagar o
            histórico; para remover esses registros, peça ao responsável.
          </li>
          <li>
            <strong>Tokens das redes:</strong> até você desconectar a conta ou
            pedir a exclusão.
          </li>
          <li>
            <strong>Tentativas de login em andamento:</strong> expiram em 10
            minutos.
          </li>
        </ul>
        <p>
          Depois que um vídeo é publicado, ele passa a seguir as regras e a
          política de retenção da própria rede, que o PulsePost não controla.
        </p>
      </Section>

      <Section title="7. Com quem compartilhamos">
        <p>
          Enviamos seu vídeo, título e legenda ao Google (YouTube), à Meta
          (Instagram) e ao TikTok somente nas redes que você selecionou. Para
          funcionar, o app usa a hospedagem e o login do Grok Build e um banco
          de dados Postgres. Esses serviços tratam dados em nosso nome. Não
          compartilhamos dados com mais ninguém, exceto por obrigação legal.
        </p>
      </Section>

      <Section title="8. Segurança">
        <p>
          Os arquivos não são servidos publicamente. Cada registro é isolado
          pela sua identidade, e as respostas da API não são guardadas em cache
          e não incluem tokens. As ações que alteram dados exigem origem
          confiável. Nenhum sistema é totalmente seguro; se houver incidente
          relevante, o responsável avisará os usuários afetados.
        </p>
      </Section>

      <Section title="9. Seus direitos (LGPD)">
        <p>
          Você pode pedir confirmação do tratamento, acesso, correção, exclusão
          dos dados, portabilidade e informações sobre o compartilhamento, e
          revogar permissões. Para exercer esses direitos, contate o
          responsável pelo app. Você pode desconectar suas contas a qualquer
          momento em Contas.
        </p>
      </Section>

      <Section title="10. Menores de idade">
        <p>
          O PulsePost é destinado a maiores de 18 anos ou a quem tenha
          autorização para usar as redes conectadas.
        </p>
      </Section>

      <Section title="11. Mudanças">
        <p>
          Podemos atualizar esta política conforme o app evolui. A data no
          topo indica a última revisão.
        </p>
      </Section>
    </LegalLayout>
  );
}
