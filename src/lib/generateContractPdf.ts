import jsPDF from "jspdf";

export interface ContractData {
  // Empresa
  empresa_razao_social: string;
  empresa_nome_fantasia: string;
  empresa_cnpj: string;
  empresa_endereco: string;
  empresa_cep: string;
  empresa_cidade: string;
  empresa_estado: string;
  empresa_telefone: string;
  empresa_email: string;
  empresa_site: string;
  empresa_responsavel_contrato: string;

  // Contratante
  nome_contratante: string;
  cpf_contratante: string;
  email_contratante: string;
  telefone_contratante: string;
  endereco_contratante: string;
  cidade_contratante: string;
  estado_contratante: string;
  cep_contratante: string;

  // Evento
  nome_aniversariante: string;
  idade_aniversariante: number;
  tema_festa: string;
  tipo_evento: string;
  unidade_evento: string;
  data_evento: string;
  dia_semana_evento: string;
  horario_inicio_evento: string;
  horario_fim_evento: string;
  duracao_evento: string;
  quantidade_convidados: number;

  // Financeiro
  valor_contrato: number;
  percentual_desconto: number;
  valor_desconto: number;
  servicos_adicionais: string;
  valor_servicos_adicionais: number;
  valor_total_final: number;

  // Pagamento
  forma_pagamento: string;
  parcelas: { numero: number; valor: number; vencimento: string }[];

  // Operacional
  convidados_extras_previstos: number;
  lista_convidados_enviada: boolean;
  servira_bebida_alcoolica: boolean;
  quantidade_garcons_adicionais: number;
  contratacao_gerador: boolean;

  // Assinatura
  cidade_assinatura: string;
  data_assinatura: string;

  // Metadados
  numero_contrato: string;
  status_contrato: string;
  data_criacao: string;
}

function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function generateContractPdf(data: ContractData) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginLeft = 20;
  const marginRight = 20;
  const contentWidth = pageWidth - marginLeft - marginRight;
  let y = 20;

  const addTitle = (text: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 40);
    doc.text(text, pageWidth / 2, y, { align: "center" });
    y += 8;
  };

  const addSectionTitle = (text: string) => {
    checkPageBreak(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(60, 60, 60);
    doc.setFillColor(245, 245, 245);
    doc.rect(marginLeft, y - 4, contentWidth, 8, "F");
    doc.text(text, marginLeft + 3, y + 1);
    y += 10;
  };

  const addField = (label: string, value: string) => {
    checkPageBreak(8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text(`${label}:`, marginLeft, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40, 40, 40);
    doc.text(value, marginLeft + 55, y);
    y += 6;
  };

  const addParagraph = (text: string) => {
    checkPageBreak(20);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    const lines = doc.splitTextToSize(text, contentWidth);
    doc.text(lines, marginLeft, y);
    y += lines.length * 4.5 + 3;
  };

  const checkPageBreak = (needed: number) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 20;
    }
  };

  // Header
  addTitle("CONTRATO DE PRESTAÇÃO DE SERVIÇOS");
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Contrato nº ${data.numero_contrato}`, pageWidth / 2, y, { align: "center" });
  y += 12;

  // 1. Empresa
  addSectionTitle("1. CONTRATADA");
  addField("Razão Social", data.empresa_razao_social);
  addField("Nome Fantasia", data.empresa_nome_fantasia);
  addField("CNPJ", data.empresa_cnpj);
  addField("Endereço", data.empresa_endereco);
  addField("CEP", data.empresa_cep);
  addField("Cidade/Estado", `${data.empresa_cidade} - ${data.empresa_estado}`);
  addField("Telefone", data.empresa_telefone);
  addField("E-mail", data.empresa_email);
  addField("Responsável", data.empresa_responsavel_contrato);
  y += 4;

  // 2. Contratante
  addSectionTitle("2. CONTRATANTE");
  addField("Nome", data.nome_contratante);
  addField("CPF", data.cpf_contratante);
  addField("E-mail", data.email_contratante);
  addField("Telefone", data.telefone_contratante);
  addField("Endereço", data.endereco_contratante);
  addField("Cidade/Estado", `${data.cidade_contratante} - ${data.estado_contratante}`);
  addField("CEP", data.cep_contratante);
  y += 4;

  // 3. Evento
  addSectionTitle("3. DADOS DO EVENTO");
  addField("Aniversariante", `${data.nome_aniversariante}, ${data.idade_aniversariante} anos`);
  addField("Tema", data.tema_festa);
  addField("Tipo", data.tipo_evento);
  addField("Unidade", data.unidade_evento);
  addField("Data", `${data.data_evento} (${data.dia_semana_evento})`);
  addField("Horário", `${data.horario_inicio_evento} às ${data.horario_fim_evento} (${data.duracao_evento})`);
  addField("Convidados", String(data.quantidade_convidados));
  y += 4;

  // 4. Financeiro
  addSectionTitle("4. VALORES");
  addField("Valor do Contrato", formatCurrency(data.valor_contrato));
  if (data.percentual_desconto > 0) {
    addField("Desconto", `${data.percentual_desconto}% (${formatCurrency(data.valor_desconto)})`);
  }
  if (data.valor_servicos_adicionais > 0) {
    addField("Serviços Adicionais", `${data.servicos_adicionais} — ${formatCurrency(data.valor_servicos_adicionais)}`);
  }
  addField("Valor Total Final", formatCurrency(data.valor_total_final));
  y += 4;

  // 5. Pagamento
  addSectionTitle("5. FORMA DE PAGAMENTO");
  addField("Forma", data.forma_pagamento);
  data.parcelas.forEach((p) => {
    addField(`Parcela ${p.numero}`, `${formatCurrency(p.valor)} — Venc.: ${p.vencimento}`);
  });
  y += 4;

  // 6. Operacional
  addSectionTitle("6. INFORMAÇÕES OPERACIONAIS");
  addField("Convidados Extras", String(data.convidados_extras_previstos));
  addField("Lista de Convidados", data.lista_convidados_enviada ? "Enviada" : "Pendente");
  addField("Bebida Alcoólica", data.servira_bebida_alcoolica ? "Sim" : "Não");
  addField("Garçons Adicionais", String(data.quantidade_garcons_adicionais));
  addField("Gerador", data.contratacao_gerador ? "Sim" : "Não");
  y += 4;

  // 7. Cláusulas
  addSectionTitle("7. CLÁUSULAS E CONDIÇÕES");
  addParagraph(
    "7.1 O presente contrato tem por objeto a prestação de serviços de organização e realização de evento infantil, conforme especificações descritas acima."
  );
  addParagraph(
    "7.2 O cancelamento por parte do CONTRATANTE com até 30 dias de antecedência resultará na devolução de 80% do valor pago. Cancelamentos com menos de 30 dias não serão reembolsados."
  );
  addParagraph(
    "7.3 A CONTRATADA se reserva o direito de substituir profissionais ou fornecedores, desde que mantida a qualidade do serviço contratado."
  );
  addParagraph(
    "7.4 Quaisquer danos causados às instalações pelos convidados serão de responsabilidade do CONTRATANTE."
  );
  addParagraph(
    "7.5 O número de convidados excedente ao contratado será cobrado com acréscimo proporcional ao valor unitário por convidado."
  );
  y += 6;

  // 8. Assinatura
  addSectionTitle("8. ASSINATURA");
  addParagraph(
    `${data.cidade_assinatura}, ${data.data_assinatura}.`
  );
  y += 15;

  // Linhas de assinatura
  checkPageBreak(40);
  const midLeft = marginLeft + contentWidth / 4;
  const midRight = marginLeft + (3 * contentWidth) / 4;

  doc.setDrawColor(150, 150, 150);
  doc.line(midLeft - 35, y, midLeft + 35, y);
  doc.line(midRight - 35, y, midRight + 35, y);
  y += 5;

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("CONTRATADA", midLeft, y, { align: "center" });
  doc.text("CONTRATANTE", midRight, y, { align: "center" });
  y += 4;
  doc.setFontSize(7);
  doc.text(data.empresa_razao_social, midLeft, y, { align: "center" });
  doc.text(data.nome_contratante, midRight, y, { align: "center" });

  return doc;
}
