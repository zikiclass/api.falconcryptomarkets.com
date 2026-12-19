// Offline interface translations. Dynamic account data and untranslated messages stay in their original language.
export type Language = "en" | "fr" | "es" | "pt";
export const languages: { code: Language; name: string; short: string }[] = [
  { code: "en", name: "English", short: "EN" },
  { code: "fr", name: "Français", short: "FR" },
  { code: "es", name: "Español", short: "ES" },
  { code: "pt", name: "Português", short: "PT" },
];
const rows: Record<string, [string, string, string]> = {
  Dashboard: ["Tableau de bord", "Panel", "Painel"],
  Deposit: ["Dépôt", "Depositar", "Depósito"],
  Withdraw: ["Retrait", "Retirar", "Retirada"],
  Assets: ["Actifs", "Activos", "Ativos"],
  Settings: ["Paramètres", "Configuración", "Configurações"],
  Services: ["Services", "Servicios", "Serviços"],
  "Cold Storage": [
    "Stockage à froid",
    "Almacenamiento en frío",
    "Armazenamento a frio",
  ],
  Cards: ["Cartes", "Tarjetas", "Cartões"],
  Subscribe: ["S’abonner", "Suscribirse", "Assinar"],
  Signals: ["Signaux", "Señales", "Sinais"],
  "Connect wallet": [
    "Connecter un portefeuille",
    "Conectar cartera",
    "Conectar carteira",
  ],
  Earn: ["Gagner", "Ganar", "Ganhar"],
  Investing: ["Investissement", "Inversiones", "Investimentos"],
  "Copy trading": ["Copie de trading", "Trading de copia", "Copy trading"],
  Mining: ["Minage", "Minería", "Mineração"],
  "Real Estate": ["Immobilier", "Bienes raíces", "Imóveis"],
  Stake: ["Staking", "Staking", "Staking"],
  Referrals: ["Parrainages", "Referidos", "Indicações"],
  Trade: ["Trading", "Operar", "Negociar"],
  Markets: ["Marchés", "Mercados", "Mercados"],
  Manage: ["Gestion", "Administrar", "Gerenciar"],
  Language: ["Langue", "Idioma", "Idioma"],
  "Choose language": ["Choisir la langue", "Elegir idioma", "Escolher idioma"],
  "Interface labels only. Account content and some messages remain in English.":
    [
      "Libellés de l’interface uniquement. Le contenu du compte et certains messages restent en anglais.",
      "Solo etiquetas de la interfaz. El contenido de la cuenta y algunos mensajes siguen en inglés.",
      "Apenas rótulos da interface. O conteúdo da conta e algumas mensagens permanecem em inglês.",
    ],
  "Open menu": ["Ouvrir le menu", "Abrir menú", "Abrir menu"],
  "Close menu": ["Fermer le menu", "Cerrar menú", "Fechar menu"],
  Notifications: ["Notifications", "Notificaciones", "Notificações"],
  "Profile menu": ["Menu du profil", "Menú de perfil", "Menu do perfil"],
  "Admin account": [
    "Compte administrateur",
    "Cuenta de administrador",
    "Conta de administrador",
  ],
  "User account": [
    "Compte utilisateur",
    "Cuenta de usuario",
    "Conta de usuário",
  ],
  "Log out": ["Se déconnecter", "Cerrar sesión", "Sair"],
  "SANDBOX ONLY": [
    "SIMULATION UNIQUEMENT",
    "SOLO SIMULACIÓN",
    "SOMENTE SIMULAÇÃO",
  ],
  "· All balances, orders, allocations and services are fictional. No real funds, trades or transfers.":
    [
      "· Tous les soldes, ordres, allocations et services sont fictifs. Aucun fonds, ordre ou transfert réel.",
      "· Todos los saldos, órdenes, asignaciones y servicios son ficticios. No hay fondos, operaciones ni transferencias reales.",
      "· Todos os saldos, ordens, alocações e serviços são fictícios. Não há fundos, operações ou transferências reais.",
    ],
  "Demo portfolio": [
    "Portefeuille fictif",
    "Cartera de prueba",
    "Carteira de demonstração",
  ],
  "Demo cash": ["Solde fictif", "Saldo de prueba", "Saldo de demonstração"],
  "Move demo money": [
    "Déplacer des fonds fictifs",
    "Mover fondos de prueba",
    "Mover fundos de demonstração",
  ],
  "Hide balance": ["Masquer le solde", "Ocultar saldo", "Ocultar saldo"],
  "Show balance": ["Afficher le solde", "Mostrar saldo", "Mostrar saldo"],
  "Hide balances": ["Masquer les soldes", "Ocultar saldos", "Ocultar saldos"],
  "Show balances": ["Afficher les soldes", "Mostrar saldos", "Mostrar saldos"],
  "More balance options": [
    "Plus d’options de solde",
    "Más opciones de saldo",
    "Mais opções de saldo",
  ],
  "Top Assets": [
    "Principaux actifs",
    "Activos principales",
    "Principais ativos",
  ],
  "View all assets": [
    "Voir tous les actifs",
    "Ver todos los activos",
    "Ver todos os ativos",
  ],
  "View demo assets": [
    "Voir les actifs fictifs",
    "Ver activos de prueba",
    "Ver ativos de demonstração",
  ],
  Overview: ["Aperçu", "Resumen", "Visão geral"],
  Categories: ["Catégories", "Categorías", "Categorias"],
  "Demo allocation": [
    "Allocation fictive",
    "Asignación de prueba",
    "Alocação de demonstração",
  ],
  "Allocated demo funds": [
    "Fonds fictifs alloués",
    "Fondos de prueba asignados",
    "Fundos de demonstração alocados",
  ],
  "Live signal strength": [
    "Force du signal en direct",
    "Intensidad de señal en vivo",
    "Força do sinal ao vivo",
  ],
  "Not connected": ["Non connecté", "No conectado", "Não conectado"],
  Cash: ["Solde", "Efectivo", "Saldo"],
  Allocated: ["Alloué", "Asignado", "Alocado"],
  Crypto: ["Crypto", "Cripto", "Cripto"],
  Stocks: ["Actions", "Acciones", "Ações"],
  Forex: ["Forex", "Forex", "Forex"],
  Buy: ["Acheter", "Comprar", "Comprar"],
  Sell: ["Vendre", "Vender", "Vender"],
  Convert: ["Convertir", "Convertir", "Converter"],
  "Show chart": ["Afficher le graphique", "Mostrar gráfico", "Mostrar gráfico"],
  "Hide chart": ["Masquer le graphique", "Ocultar gráfico", "Ocultar gráfico"],
  "Third-party chart; demo orders use fixed test prices, not chart prices.": [
    "Graphique tiers ; les ordres fictifs utilisent des prix de test fixes.",
    "Gráfico de terceros; las órdenes de prueba usan precios fijos.",
    "Gráfico de terceiros; as ordens de demonstração usam preços fixos.",
  ],
  "Sandbox only · fixed test quotes, not live prices. No leverage, real execution or returns.":
    [
      "Simulation uniquement · prix de test fixes, pas de cours en direct. Aucun effet de levier, ordre réel ou rendement.",
      "Solo simulación · cotizaciones fijas, no precios en vivo. Sin apalancamiento, ejecución real ni rendimientos.",
      "Somente simulação · cotações fixas, não preços ao vivo. Sem alavancagem, execução real ou retornos.",
    ],
  "Demo asset:": [
    "Actif fictif :",
    "Activo de prueba:",
    "Ativo de demonstração:",
  ],
  "From asset:": ["Actif d’origine :", "Activo de origen:", "Ativo de origem:"],
  "To asset:": [
    "Actif de destination :",
    "Activo de destino:",
    "Ativo de destino:",
  ],
  "From quantity:": [
    "Quantité de départ :",
    "Cantidad de origen:",
    "Quantidade de origem:",
  ],
  "Quantity (units):": [
    "Quantité (unités) :",
    "Cantidad (unidades):",
    "Quantidade (unidades):",
  ],
  "Available demo cash": [
    "Solde fictif disponible",
    "Saldo de prueba disponible",
    "Saldo de demonstração disponível",
  ],
  "Demo units held": [
    "Unités fictives détenues",
    "Unidades de prueba disponibles",
    "Unidades de demonstração em carteira",
  ],
  "Fixed test quote": [
    "Prix de test fixe",
    "Cotización fija de prueba",
    "Cotação fixa de teste",
  ],
  "Approximate demo value": [
    "Valeur fictive approximative",
    "Valor aproximado de prueba",
    "Valor aproximado de demonstração",
  ],
  "Simulate Buy": ["Simuler un achat", "Simular compra", "Simular compra"],
  "Simulate Sell": ["Simuler une vente", "Simular venta", "Simular venda"],
  "Simulate Convert": [
    "Simuler une conversion",
    "Simular conversión",
    "Simular conversão",
  ],
  "Demo orders": [
    "Ordres fictifs",
    "Órdenes de prueba",
    "Ordens de demonstração",
  ],
  "Filled demo orders": [
    "Ordres fictifs exécutés",
    "Órdenes de prueba completadas",
    "Ordens de demonstração concluídas",
  ],
  All: ["Tout", "Todos", "Todos"],
  Completed: ["Terminé", "Completado", "Concluído"],
  Date: ["Date", "Fecha", "Data"],
  Asset: ["Actif", "Activo", "Ativo"],
  Side: ["Sens", "Tipo", "Lado"],
  Units: ["Unités", "Unidades", "Unidades"],
  "Fixed quote": ["Prix fixe", "Cotización fija", "Cotação fixa"],
  "Demo total": ["Total fictif", "Total de prueba", "Total de demonstração"],
  "No simulated orders yet.": [
    "Aucun ordre simulé.",
    "Aún no hay órdenes simuladas.",
    "Ainda não há ordens simuladas.",
  ],
  "Demo deposits": [
    "Dépôts fictifs",
    "Depósitos de prueba",
    "Depósitos de demonstração",
  ],
  "Demo withdrawals": [
    "Retraits fictifs",
    "Retiros de prueba",
    "Retiradas de demonstração",
  ],
  "Add demo funds": [
    "Ajouter des fonds fictifs",
    "Añadir fondos de prueba",
    "Adicionar fundos de demonstração",
  ],
  "Remove demo funds": [
    "Retirer des fonds fictifs",
    "Retirar fondos de prueba",
    "Retirar fundos de demonstração",
  ],
  "Demo amount in USD": [
    "Montant fictif en USD",
    "Importe de prueba en USD",
    "Valor de demonstração em USD",
  ],
  "Confirm simulation": [
    "Confirmer la simulation",
    "Confirmar simulación",
    "Confirmar simulação",
  ],
  Cancel: ["Annuler", "Cancelar", "Cancelar"],
  "Working…": ["Traitement…", "Procesando…", "Processando…"],
  "Processing…": ["Traitement…", "Procesando…", "Processando…"],
  "Loading sandbox entries…": [
    "Chargement des opérations fictives…",
    "Cargando movimientos de prueba…",
    "Carregando lançamentos de demonstração…",
  ],
  "No sandbox entries yet.": [
    "Aucune opération fictive.",
    "Aún no hay movimientos de prueba.",
    "Ainda não há lançamentos de demonstração.",
  ],
  "Download sandbox statement (CSV)": [
    "Télécharger le relevé fictif (CSV)",
    "Descargar extracto de prueba (CSV)",
    "Baixar extrato de demonstração (CSV)",
  ],
  "Download statement": [
    "Télécharger le relevé",
    "Descargar extracto",
    "Baixar extrato",
  ],
  Reference: ["Référence", "Referencia", "Referência"],
  Method: ["Méthode", "Método", "Método"],
  Amount: ["Montant", "Importe", "Valor"],
  "Balance after": ["Solde après", "Saldo posterior", "Saldo após"],
  Status: ["Statut", "Estado", "Status"],
  Simulated: ["Simulé", "Simulado", "Simulado"],
  Sandbox: ["Simulation", "Simulación", "Simulação"],
  "Demo portfolio value": [
    "Valeur du portefeuille fictif",
    "Valor de la cartera de prueba",
    "Valor da carteira de demonstração",
  ],
  "All demo assets": [
    "Tous les actifs fictifs",
    "Todos los activos de prueba",
    "Todos os ativos de demonstração",
  ],
  "Search assets": ["Rechercher des actifs", "Buscar activos", "Buscar ativos"],
  "Search demo assets": [
    "Rechercher des actifs fictifs",
    "Buscar activos de prueba",
    "Buscar ativos de demonstração",
  ],
  "All assets": ["Tous les actifs", "Todos los activos", "Todos os ativos"],
  "Crypto assets": ["Cryptoactifs", "Criptoactivos", "Criptoativos"],
  "Stocks assets": ["Actions", "Acciones", "Ações"],
  "Forex assets": ["Devises", "Divisas", "Câmbio"],
  Type: ["Type", "Tipo", "Tipo"],
  "Demo units": [
    "Unités fictives",
    "Unidades de prueba",
    "Unidades de demonstração",
  ],
  "Demo value": ["Valeur fictive", "Valor de prueba", "Valor de demonstração"],
  "Recent sandbox activity": [
    "Activité récente de simulation",
    "Actividad de prueba reciente",
    "Atividade recente de demonstração",
  ],
  "No sandbox activity yet.": [
    "Aucune activité fictive.",
    "Aún no hay actividad de prueba.",
    "Ainda não há atividade de demonstração.",
  ],
  Explore: ["Explorer", "Explorar", "Explorar"],
  "My demo allocations": [
    "Mes allocations fictives",
    "Mis asignaciones de prueba",
    "Minhas alocações de demonstração",
  ],
  "Simulate allocation": [
    "Simuler une allocation",
    "Simular asignación",
    "Simular alocação",
  ],
  "Demo amount (USD)": [
    "Montant fictif (USD)",
    "Importe de prueba (USD)",
    "Valor de demonstração (USD)",
  ],
  "Confirm demo": [
    "Confirmer la simulation",
    "Confirmar prueba",
    "Confirmar demonstração",
  ],
  "No demo allocations yet.": [
    "Aucune allocation fictive.",
    "Aún no hay asignaciones de prueba.",
    "Ainda não há alocações de demonstração.",
  ],
  "Demo product": [
    "Produit fictif",
    "Producto de prueba",
    "Produto de demonstração",
  ],
  Opened: ["Ouvert", "Abierto", "Aberto"],
  Principal: ["Capital", "Capital", "Principal"],
  Action: ["Action", "Acción", "Ação"],
  "Close demo": [
    "Clore la simulation",
    "Cerrar prueba",
    "Encerrar demonstração",
  ],
  "Demo cards": [
    "Cartes fictives",
    "Tarjetas de prueba",
    "Cartões de demonstração",
  ],
  "Demo wallet labels": [
    "Étiquettes de portefeuille fictif",
    "Etiquetas de cartera de prueba",
    "Etiquetas de carteira de demonstração",
  ],
  "Demo cold storage labels": [
    "Étiquettes de stockage fictif",
    "Etiquetas de almacenamiento de prueba",
    "Etiquetas de armazenamento de demonstração",
  ],
  "Demo label": [
    "Étiquette fictive",
    "Etiqueta de prueba",
    "Etiqueta de demonstração",
  ],
  "Add demo label": [
    "Ajouter une étiquette fictive",
    "Añadir etiqueta de prueba",
    "Adicionar etiqueta de demonstração",
  ],
  "No demo records yet.": [
    "Aucun enregistrement fictif.",
    "Aún no hay registros de prueba.",
    "Ainda não há registros de demonstração.",
  ],
  Label: ["Étiquette", "Etiqueta", "Etiqueta"],
  Created: ["Créé", "Creado", "Criado"],
  "Cancel demo": [
    "Annuler la simulation",
    "Cancelar prueba",
    "Cancelar demonstração",
  ],
  "Demo referrals": [
    "Parrainages fictifs",
    "Referidos de prueba",
    "Indicações de demonstração",
  ],
  "Demo accounts invited": [
    "Comptes fictifs invités",
    "Cuentas de prueba invitadas",
    "Contas de demonstração convidadas",
  ],
  "Your demo invitation link": [
    "Votre lien d’invitation fictif",
    "Tu enlace de invitación de prueba",
    "Seu link de convite de demonstração",
  ],
  "Copy link": ["Copier le lien", "Copiar enlace", "Copiar link"],
  "Sandbox markets": [
    "Marchés fictifs",
    "Mercados de prueba",
    "Mercados de demonstração",
  ],
  Symbol: ["Symbole", "Símbolo", "Símbolo"],
  "Simulate trade": [
    "Simuler une opération",
    "Simular operación",
    "Simular operação",
  ],
  "Demo support": [
    "Assistance fictive",
    "Soporte de prueba",
    "Suporte de demonstração",
  ],
  "Support tickets": [
    "Demandes d’assistance",
    "Tickets de soporte",
    "Chamados de suporte",
  ],
  Subject: ["Sujet", "Asunto", "Assunto"],
  "How can we help with the demo?": [
    "Comment pouvons-nous vous aider avec la simulation ?",
    "¿Cómo podemos ayudarte con la demostración?",
    "Como podemos ajudar com a demonstração?",
  ],
  "Create demo ticket": [
    "Créer une demande fictive",
    "Crear ticket de prueba",
    "Criar chamado de demonstração",
  ],
  "No demo tickets yet.": [
    "Aucune demande fictive.",
    "Aún no hay tickets de prueba.",
    "Ainda não há chamados de demonstração.",
  ],
  "Loading tickets…": [
    "Chargement des demandes…",
    "Cargando tickets…",
    "Carregando chamados…",
  ],
  "Loading messages…": [
    "Chargement des messages…",
    "Cargando mensajes…",
    "Carregando mensagens…",
  ],
  Reply: ["Réponse", "Respuesta", "Resposta"],
  "Send reply": ["Envoyer la réponse", "Enviar respuesta", "Enviar resposta"],
  "Close ticket": ["Clore la demande", "Cerrar ticket", "Fechar chamado"],
  "Select a ticket to read its messages.": [
    "Sélectionnez une demande pour lire les messages.",
    "Selecciona un ticket para leer sus mensajes.",
    "Selecione um chamado para ler as mensagens.",
  ],
  "Account details": [
    "Détails du compte",
    "Datos de la cuenta",
    "Detalhes da conta",
  ],
  "Display name": ["Nom d’affichage", "Nombre visible", "Nome de exibição"],
  "Email address": [
    "Adresse e-mail",
    "Correo electrónico",
    "Endereço de e-mail",
  ],
  Role: ["Rôle", "Rol", "Função"],
  "Save name": ["Enregistrer le nom", "Guardar nombre", "Salvar nome"],
  "Change password": [
    "Modifier le mot de passe",
    "Cambiar contraseña",
    "Alterar senha",
  ],
  "Current password": [
    "Mot de passe actuel",
    "Contraseña actual",
    "Senha atual",
  ],
  "New password (10–72 bytes)": [
    "Nouveau mot de passe (10 à 72 octets)",
    "Nueva contraseña (10–72 bytes)",
    "Nova senha (10–72 bytes)",
  ],
  "Repeat new password": [
    "Confirmer le nouveau mot de passe",
    "Repetir nueva contraseña",
    "Repetir nova senha",
  ],
  Users: ["Utilisateurs", "Usuarios", "Usuários"],
  Payments: ["Paiements", "Pagos", "Pagamentos"],
  Withdrawals: ["Retraits", "Retiros", "Retiradas"],
  Trades: ["Opérations", "Operaciones", "Operações"],
  Investments: ["Investissements", "Inversiones", "Investimentos"],
  "Copy Trading": ["Copie de trading", "Trading de copia", "Copy trading"],
  Minings: ["Minage", "Minería", "Mineração"],
  Stakings: ["Staking", "Staking", "Staking"],
  Wallets: ["Portefeuilles", "Carteras", "Carteiras"],
  Subscriptions: ["Abonnements", "Suscripciones", "Assinaturas"],
  Products: ["Produits", "Productos", "Produtos"],
  Support: ["Assistance", "Soporte", "Suporte"],
  "Audit log": [
    "Journal d’audit",
    "Registro de auditoría",
    "Registro de auditoria",
  ],
  "Search users": [
    "Rechercher des utilisateurs",
    "Buscar usuarios",
    "Buscar usuários",
  ],
  User: ["Utilisateur", "Usuario", "Usuário"],
  "Last login": ["Dernière connexion", "Último acceso", "Último acesso"],
  Registered: ["Inscrit", "Registrado", "Registrado"],
  Actions: ["Actions", "Acciones", "Ações"],
  "Make admin": [
    "Nommer administrateur",
    "Hacer administrador",
    "Tornar administrador",
  ],
  "Make user": ["Nommer utilisateur", "Hacer usuario", "Tornar usuário"],
  Block: ["Bloquer", "Bloquear", "Bloquear"],
  Unblock: ["Débloquer", "Desbloquear", "Desbloquear"],
  "Add demo product": [
    "Ajouter un produit fictif",
    "Añadir producto de prueba",
    "Adicionar produto de demonstração",
  ],
  "Save demo product": [
    "Enregistrer le produit fictif",
    "Guardar producto de prueba",
    "Salvar produto de demonstração",
  ],
  Edit: ["Modifier", "Editar", "Editar"],
  "Welcome back!": [
    "Bon retour !",
    "¡Bienvenido de nuevo!",
    "Boas-vindas de volta!",
  ],
  "Get started": ["Commencer", "Empezar", "Começar"],
  "Log in to your account": [
    "Connectez-vous à votre compte",
    "Inicia sesión en tu cuenta",
    "Entre na sua conta",
  ],
  "Create a new account": [
    "Créer un nouveau compte",
    "Crear una cuenta nueva",
    "Criar uma nova conta",
  ],
  "First name": ["Prénom", "Nombre", "Nome"],
  "Last name": ["Nom", "Apellido", "Sobrenome"],
  Password: ["Mot de passe", "Contraseña", "Senha"],
  "Repeat password": [
    "Confirmer le mot de passe",
    "Repetir contraseña",
    "Repetir senha",
  ],
  "Repeat your password": [
    "Confirmez votre mot de passe",
    "Repite tu contraseña",
    "Repita sua senha",
  ],
  "Password (10 characters minimum)": [
    "Mot de passe (10 caractères minimum)",
    "Contraseña (mínimo 10 caracteres)",
    "Senha (mínimo 10 caracteres)",
  ],
  "Show password": [
    "Afficher le mot de passe",
    "Mostrar contraseña",
    "Mostrar senha",
  ],
  "Hide password": [
    "Masquer le mot de passe",
    "Ocultar contraseña",
    "Ocultar senha",
  ],
  "Log in": ["Se connecter", "Iniciar sesión", "Entrar"],
  Register: ["S’inscrire", "Registrarse", "Cadastrar"],
  "Create account": ["Créer un compte", "Crear cuenta", "Criar conta"],
  "Please wait…": ["Veuillez patienter…", "Espera un momento…", "Aguarde…"],
  "Back to homepage": [
    "Retour à l’accueil",
    "Volver al inicio",
    "Voltar ao início",
  ],
  "Reset not connected": [
    "Réinitialisation non disponible",
    "Restablecimiento no disponible",
    "Redefinição não disponível",
  ],
  Success: ["Réussi", "Correcto", "Sucesso"],
  Error: ["Erreur", "Error", "Erro"],
  Information: ["Information", "Información", "Informação"],
  "Dismiss notification": [
    "Fermer la notification",
    "Cerrar notificación",
    "Fechar notificação",
  ],
  "Changes saved.": [
    "Modifications enregistrées.",
    "Cambios guardados.",
    "Alterações salvas.",
  ],
  "Something went wrong. Please try again.": [
    "Une erreur s’est produite. Réessayez.",
    "Ocurrió un error. Inténtalo de nuevo.",
    "Ocorreu um erro. Tente novamente.",
  ],
  "Loading your account…": [
    "Chargement de votre compte…",
    "Cargando tu cuenta…",
    "Carregando sua conta…",
  ],
  "A practice ledger only. These actions do not move real money or create payment requests.":
    [
      "Registre de simulation uniquement. Ces actions ne déplacent aucun argent réel et ne créent aucune demande de paiement.",
      "Solo es un registro de prueba. Estas acciones no mueven dinero real ni crean solicitudes de pago.",
      "Apenas um registro de demonstração. Estas ações não movimentam dinheiro real nem criam solicitações de pagamento.",
    ],
  "All demo entries complete immediately, so both filters show the same entries.":
    [
      "Toutes les opérations fictives sont immédiates ; les deux filtres affichent les mêmes données.",
      "Todos los movimientos de prueba se completan al instante; ambos filtros muestran lo mismo.",
      "Todos os lançamentos de demonstração são imediatos; ambos os filtros mostram os mesmos dados.",
    ],
  "Fictional sandbox products · no real services or returns": [
    "Produits fictifs · aucun service réel ni rendement",
    "Productos ficticios · sin servicios reales ni rendimientos",
    "Produtos fictícios · sem serviços reais ou retornos",
  ],
  "Never enter a seed phrase, private key, password or card number.": [
    "Ne saisissez jamais de phrase de récupération, de clé privée, de mot de passe ou de numéro de carte.",
    "Nunca introduzcas una frase semilla, clave privada, contraseña o número de tarjeta.",
    "Nunca insira frase de recuperação, chave privada, senha ou número de cartão.",
  ],
  "This stores a label only. It does not issue a card, connect a wallet or hold assets.":
    [
      "Seule une étiquette est enregistrée. Aucune carte, connexion de portefeuille ou conservation d’actifs.",
      "Solo se guarda una etiqueta. No emite tarjetas, conecta carteras ni custodia activos.",
      "Apenas uma etiqueta é salva. Não emite cartões, conecta carteiras nem guarda ativos.",
    ],
  "Messages stay in this demo database. Do not send passwords, private keys, financial or identity documents.":
    [
      "Les messages restent dans cette base fictive. Ne transmettez aucun mot de passe, clé privée ou document financier ou d’identité.",
      "Los mensajes permanecen en esta base de prueba. No envíes contraseñas, claves privadas ni documentos financieros o de identidad.",
      "As mensagens ficam nesta base de demonstração. Não envie senhas, chaves privadas ou documentos financeiros ou de identidade.",
    ],
  "Demo registration. Do not enter sensitive or real financial information.": [
    "Inscription fictive. Ne saisissez aucune donnée sensible ou financière réelle.",
    "Registro de prueba. No introduzcas información sensible o financiera real.",
    "Cadastro de demonstração. Não insira dados sensíveis ou financeiros reais.",
  ],
  "Administration applies only to this sandbox. Lists show up to 200 records; no real payments are processed.":
    [
      "Administration de la simulation uniquement. Les listes affichent 200 enregistrements au maximum ; aucun paiement réel.",
      "Administración solo de esta simulación. Las listas muestran hasta 200 registros; no se procesan pagos reales.",
      "Administração apenas desta simulação. As listas exibem até 200 registros; nenhum pagamento real é processado.",
    ],
  "Have an account?": [
    "Vous avez déjà un compte ?",
    "¿Ya tienes cuenta?",
    "Já tem uma conta?",
  ],
  "Don’t have an account?": [
    "Vous n’avez pas de compte ?",
    "¿No tienes cuenta?",
    "Não tem uma conta?",
  ],
  "Don't have an account?": [
    "Vous n’avez pas de compte ?",
    "¿No tienes cuenta?",
    "Não tem uma conta?",
  ],
  "Passwords do not match.": [
    "Les mots de passe ne correspondent pas.",
    "Las contraseñas no coinciden.",
    "As senhas não coincidem.",
  ],
  "Invalid email or password.": [
    "Adresse e-mail ou mot de passe incorrect.",
    "Correo electrónico o contraseña incorrectos.",
    "E-mail ou senha incorretos.",
  ],
  "Please sign in.": [
    "Veuillez vous connecter.",
    "Inicia sesión.",
    "Entre na sua conta.",
  ],
  "Administrator access required.": [
    "Accès administrateur requis.",
    "Se requiere acceso de administrador.",
    "Acesso de administrador necessário.",
  ],
  "Your session expired. Refresh and retry.": [
    "Votre session a expiré. Actualisez et réessayez.",
    "Tu sesión ha caducado. Actualiza e inténtalo de nuevo.",
    "Sua sessão expirou. Atualize e tente novamente.",
  ],
  "Cannot reach the PHP API.": [
    "Impossible de joindre l’API PHP.",
    "No se puede conectar con la API PHP.",
    "Não foi possível conectar à API PHP.",
  ],
  "Cannot reach the PHP API. Check the deployment and try again.": [
    "Impossible de joindre l’API PHP. Vérifiez le déploiement et réessayez.",
    "No se puede conectar con la API PHP. Revisa la instalación e inténtalo de nuevo.",
    "Não foi possível conectar à API PHP. Verifique a implantação e tente novamente.",
  ],
  "Request failed.": [
    "La demande a échoué.",
    "La solicitud falló.",
    "A solicitação falhou.",
  ],
  "Account created. Welcome!": [
    "Compte créé. Bienvenue !",
    "Cuenta creada. ¡Bienvenido!",
    "Conta criada. Boas-vindas!",
  ],
  "Welcome back.": [
    "Connexion réussie.",
    "Sesión iniciada correctamente.",
    "Entrada realizada com sucesso.",
  ],
  "Signed out successfully.": [
    "Déconnexion réussie.",
    "Sesión cerrada correctamente.",
    "Saída realizada com sucesso.",
  ],
  "Profile updated.": [
    "Profil mis à jour.",
    "Perfil actualizado.",
    "Perfil atualizado.",
  ],
  "Password changed.": [
    "Mot de passe modifié.",
    "Contraseña cambiada.",
    "Senha alterada.",
  ],
  "User access updated.": [
    "Accès utilisateur mis à jour.",
    "Acceso del usuario actualizado.",
    "Acesso do usuário atualizado.",
  ],
  "Demo balance updated. No real funds moved.": [
    "Solde fictif mis à jour. Aucun fonds réel déplacé.",
    "Saldo de prueba actualizado. No se movió dinero real.",
    "Saldo de demonstração atualizado. Nenhum dinheiro real foi movimentado.",
  ],
  "Demo order recorded. No real trade was made.": [
    "Ordre fictif enregistré. Aucune opération réelle.",
    "Orden de prueba registrada. No se realizó ninguna operación real.",
    "Ordem de demonstração registrada. Nenhuma operação real foi feita.",
  ],
  "Demo conversion recorded.": [
    "Conversion fictive enregistrée.",
    "Conversión de prueba registrada.",
    "Conversão de demonstração registrada.",
  ],
  "Demo allocation created.": [
    "Allocation fictive créée.",
    "Asignación de prueba creada.",
    "Alocação de demonstração criada.",
  ],
  "Demo allocation closed.": [
    "Allocation fictive close.",
    "Asignación de prueba cerrada.",
    "Alocação de demonstração encerrada.",
  ],
  "Demo label created.": [
    "Étiquette fictive créée.",
    "Etiqueta de prueba creada.",
    "Etiqueta de demonstração criada.",
  ],
  "Demo label cancelled.": [
    "Étiquette fictive annulée.",
    "Etiqueta de prueba cancelada.",
    "Etiqueta de demonstração cancelada.",
  ],
  "Demo support ticket created.": [
    "Demande d’assistance fictive créée.",
    "Ticket de soporte de prueba creado.",
    "Chamado de suporte de demonstração criado.",
  ],
  "Reply saved.": [
    "Réponse enregistrée.",
    "Respuesta guardada.",
    "Resposta salva.",
  ],
  "Ticket closed.": ["Demande close.", "Ticket cerrado.", "Chamado encerrado."],
  "Notifications marked as read.": [
    "Notifications marquées comme lues.",
    "Notificaciones marcadas como leídas.",
    "Notificações marcadas como lidas.",
  ],
  "Demo product saved.": [
    "Produit fictif enregistré.",
    "Producto de prueba guardado.",
    "Produto de demonstração salvo.",
  ],
  "Insufficient sandbox balance.": [
    "Solde fictif insuffisant.",
    "Saldo de prueba insuficiente.",
    "Saldo de demonstração insuficiente.",
  ],
  "Insufficient sandbox funds.": [
    "Fonds fictifs insuffisants.",
    "Fondos de prueba insuficientes.",
    "Fundos de demonstração insuficientes.",
  ],
  "Insufficient sandbox units.": [
    "Unités fictives insuffisantes.",
    "Unidades de prueba insuficientes.",
    "Unidades de demonstração insuficientes.",
  ],
  "Current password is incorrect.": [
    "Le mot de passe actuel est incorrect.",
    "La contraseña actual es incorrecta.",
    "A senha atual está incorreta.",
  ],
  "This request was already submitted. Refresh to see the result.": [
    "Cette demande a déjà été envoyée. Actualisez pour voir le résultat.",
    "Esta solicitud ya se envió. Actualiza para ver el resultado.",
    "Esta solicitação já foi enviada. Atualize para ver o resultado.",
  ],
  "Available demo cash:": [
    "Solde fictif disponible :",
    "Saldo de prueba disponible:",
    "Saldo de demonstração disponível:",
  ],
  Holdings: ["Avoirs", "Tenencias", "Posições"],
  "Demo minimum": [
    "Minimum fictif",
    "Mínimo de prueba",
    "Mínimo de demonstração",
  ],
  "Forgot your password?": [
    "Mot de passe oublié ?",
    "¿Olvidaste tu contraseña?",
    "Esqueceu a senha?",
  ],
  "Access denied": ["Accès refusé", "Acceso denegado", "Acesso negado"],
  "Add fictional demo funds? No real transfer will occur.": [
    "Ajouter des fonds fictifs ? Aucun transfert réel ne sera effectué.",
    "¿Añadir fondos ficticios de prueba? No se realizará ninguna transferencia real.",
    "Adicionar fundos fictícios de demonstração? Nenhuma transferência real será feita.",
  ],
  "Remove fictional demo funds? No real transfer will occur.": [
    "Retirer des fonds fictifs ? Aucun transfert réel ne sera effectué.",
    "¿Retirar fondos ficticios de prueba? No se realizará ninguna transferencia real.",
    "Retirar fundos fictícios de demonstração? Nenhuma transferência real será feita.",
  ],
  "Simulate this order using fictional funds and fixed test quotes? No real transaction will occur.":
    [
      "Simuler cet ordre avec des fonds fictifs et des prix de test fixes ? Aucune transaction réelle ne sera effectuée.",
      "¿Simular esta orden con fondos ficticios y cotizaciones fijas? No se realizará ninguna transacción real.",
      "Simular esta ordem com fundos fictícios e cotações fixas? Nenhuma transação real será feita.",
    ],
  "Create this fictional sandbox allocation? No real investment, service or return is created.":
    [
      "Créer cette allocation fictive ? Aucun investissement, service ou rendement réel ne sera créé.",
      "¿Crear esta asignación ficticia? No se creará ninguna inversión, servicio ni rendimiento real.",
      "Criar esta alocação fictícia? Nenhum investimento, serviço ou retorno real será criado.",
    ],
  "Close this demo allocation and return its original demo principal? No profit is simulated.":
    [
      "Clore cette allocation fictive et restituer le capital fictif initial ? Aucun bénéfice n’est simulé.",
      "¿Cerrar esta asignación de prueba y devolver el capital ficticio inicial? No se simulan ganancias.",
      "Encerrar esta alocação de demonstração e devolver o principal fictício inicial? Nenhum lucro é simulado.",
    ],
  "Create a fictional label only? No real card, wallet, storage or connection will be created.":
    [
      "Créer uniquement une étiquette fictive ? Aucune carte, portefeuille, stockage ou connexion réelle ne sera créé.",
      "¿Crear solo una etiqueta ficticia? No se creará ninguna tarjeta, cartera, almacenamiento o conexión real.",
      "Criar apenas uma etiqueta fictícia? Nenhum cartão, carteira, armazenamento ou conexão real será criado.",
    ],
  "Cancel this demo record?": [
    "Annuler cet enregistrement fictif ?",
    "¿Cancelar este registro de prueba?",
    "Cancelar este registro de demonstração?",
  ],
  "Close this demo support ticket?": [
    "Clore cette demande d’assistance fictive ?",
    "¿Cerrar este ticket de soporte de prueba?",
    "Fechar este chamado de suporte de demonstração?",
  ],
  "Change access for": [
    "Modifier l’accès de",
    "Cambiar acceso de",
    "Alterar acesso de",
  ],
  admin: ["administrateur", "administrador", "administrador"],
  user: ["utilisateur", "usuario", "usuário"],
  active: ["actif", "activo", "ativo"],
  blocked: ["bloqué", "bloqueado", "bloqueado"],
  "Demo balance updated. No real funds were transferred.": [
    "Solde fictif mis à jour. Aucun fonds réel transféré.",
    "Saldo de prueba actualizado. No se transfirieron fondos reales.",
    "Saldo de demonstração atualizado. Nenhum fundo real foi transferido.",
  ],
  "Demo allocation created. No real service was activated.": [
    "Allocation fictive créée. Aucun service réel activé.",
    "Asignación de prueba creada. No se activó ningún servicio real.",
    "Alocação de demonstração criada. Nenhum serviço real foi ativado.",
  ],
  "Demo principal returned.": [
    "Capital fictif restitué.",
    "Capital de prueba devuelto.",
    "Principal de demonstração devolvido.",
  ],
  "Demo record created.": [
    "Enregistrement fictif créé.",
    "Registro de prueba creado.",
    "Registro de demonstração criado.",
  ],
  "Demo invitation link copied.": [
    "Lien d’invitation fictif copié.",
    "Enlace de invitación de prueba copiado.",
    "Link de convite de demonstração copiado.",
  ],
  "Copy the link manually from the field.": [
    "Copiez manuellement le lien depuis le champ.",
    "Copia el enlace manualmente desde el campo.",
    "Copie o link manualmente do campo.",
  ],
  "Profile name updated.": [
    "Nom du profil mis à jour.",
    "Nombre del perfil actualizado.",
    "Nome do perfil atualizado.",
  ],
  "New passwords do not match.": [
    "Les nouveaux mots de passe ne correspondent pas.",
    "Las nuevas contraseñas no coinciden.",
    "As novas senhas não coincidem.",
  ],
  "Password changed. Existing sessions on other devices are not automatically revoked.":
    [
      "Mot de passe modifié. Les sessions existantes sur d’autres appareils ne sont pas révoquées automatiquement.",
      "Contraseña cambiada. Las sesiones existentes en otros dispositivos no se cierran automáticamente.",
      "Senha alterada. Sessões existentes em outros dispositivos não são encerradas automaticamente.",
    ],
  "Simulation recorded. No real transaction was made.": [
    "Simulation enregistrée. Aucune transaction réelle effectuée.",
    "Simulación registrada. No se realizó ninguna transacción real.",
    "Simulação registrada. Nenhuma transação real foi feita.",
  ],
  "Sandbox notifications": [
    "Notifications fictives",
    "Notificaciones de prueba",
    "Notificações de demonstração",
  ],
  "Close notifications": [
    "Fermer les notifications",
    "Cerrar notificaciones",
    "Fechar notificações",
  ],
  "Mark all read": [
    "Tout marquer comme lu",
    "Marcar todo como leído",
    "Marcar tudo como lido",
  ],
  "No notifications yet.": [
    "Aucune notification.",
    "Aún no hay notificaciones.",
    "Ainda não há notificações.",
  ],
  "Sandbox cash": ["Solde fictif", "Saldo de prueba", "Saldo de demonstração"],
  "Unable to load your account": [
    "Impossible de charger votre compte",
    "No se puede cargar tu cuenta",
    "Não foi possível carregar sua conta",
  ],
  "Go to login": [
    "Aller à la connexion",
    "Ir al inicio de sesión",
    "Ir para o login",
  ],
  "Page not found": [
    "Page introuvable",
    "Página no encontrada",
    "Página não encontrada",
  ],
  "This action is not connected to a real-world provider.": [
    "Cette action n’est reliée à aucun prestataire réel.",
    "Esta acción no está conectada a un proveedor real.",
    "Esta ação não está conectada a um provedor real.",
  ],
  Dismiss: ["Fermer", "Cerrar", "Fechar"],
  "Demo allocations": [
    "Allocations fictives",
    "Asignaciones de prueba",
    "Alocações de demonstração",
  ],
  "Top assets view": [
    "Vue des principaux actifs",
    "Vista de activos principales",
    "Visualização dos principais ativos",
  ],
  "Overview view": ["Vue d’ensemble", "Vista general", "Visão geral"],
  "Values use fixed test quotes, not market prices.": [
    "Les valeurs utilisent des prix de test fixes, pas des prix de marché.",
    "Los valores usan precios de prueba fijos, no precios de mercado.",
    "Os valores usam cotações fixas de teste, não preços de mercado.",
  ],
  "These are simulated holdings, not custody or ownership of real assets.": [
    "Ces positions sont fictives : aucune détention ni propriété d’actifs réels.",
    "Estas posiciones son simuladas; no hay custodia ni propiedad de activos reales.",
    "Estas posições são simuladas; não há custódia ou propriedade de ativos reais.",
  ],
  "Open demo trading": [
    "Ouvrir le trading fictif",
    "Abrir operaciones de prueba",
    "Abrir negociação de demonstração",
  ],
  "Loading sandbox activity…": [
    "Chargement de l’activité fictive…",
    "Cargando actividad de prueba…",
    "Carregando atividade de demonstração…",
  ],
  "Loading demo allocations…": [
    "Chargement des allocations fictives…",
    "Cargando asignaciones de prueba…",
    "Carregando alocações de demonstração…",
  ],
  "Closing returns demo principal only; no profit is generated.": [
    "La clôture ne restitue que le capital fictif ; aucun bénéfice.",
    "El cierre solo devuelve el capital ficticio; no genera ganancias.",
    "O encerramento devolve apenas o principal fictício; nenhum lucro é gerado.",
  ],
  "Example: My practice label": [
    "Exemple : mon étiquette fictive",
    "Ejemplo: mi etiqueta de prueba",
    "Exemplo: minha etiqueta de demonstração",
  ],
  "Loading demo records…": [
    "Chargement des enregistrements fictifs…",
    "Cargando registros de prueba…",
    "Carregando registros de demonstração…",
  ],
  "The link associates a newly registered demo account with your account. No commissions, rewards or payments are calculated.":
    [
      "Le lien associe un nouveau compte fictif au vôtre. Aucune commission, récompense ou paiement n’est calculé.",
      "El enlace asocia una nueva cuenta de prueba con la tuya. No se calculan comisiones, recompensas ni pagos.",
      "O link associa uma nova conta de demonstração à sua. Nenhuma comissão, recompensa ou pagamento é calculado.",
    ],
  "These fixed example quotes are not live market prices. The chart on the trade page is a separate third-party widget.":
    [
      "Ces cotations fictives fixes ne sont pas des prix de marché. Le graphique est fourni séparément par un tiers.",
      "Estas cotizaciones fijas de ejemplo no son precios en vivo. El gráfico es un widget externo independiente.",
      "Estas cotações fixas de exemplo não são preços ao vivo. O gráfico é um widget externo independente.",
    ],
  "The chart is supplied by TradingView and may show live/delayed data; demo orders use separate, fixed test quotes and never reach a broker.":
    [
      "Le graphique TradingView peut afficher des données en direct ou différées ; les ordres fictifs utilisent des prix fixes séparés et ne sont jamais transmis à un courtier.",
      "El gráfico de TradingView puede mostrar datos en vivo o diferidos; las órdenes de prueba usan precios fijos separados y no llegan a un corredor.",
      "O gráfico do TradingView pode mostrar dados ao vivo ou atrasados; as ordens de demonstração usam preços fixos separados e não chegam a uma corretora.",
    ],
  "Conversions use fixed test quotes; rounding remainder returns to demo cash.":
    [
      "Les conversions utilisent des prix de test fixes ; le reliquat d’arrondi revient au solde fictif.",
      "Las conversiones usan cotizaciones fijas; el resto por redondeo vuelve al saldo de prueba.",
      "Conversões usam cotações fixas; o valor residual do arredondamento retorna ao saldo de demonstração.",
    ],
  "Orders are immediately simulated at fixed test quotes; none reach a broker.":
    [
      "Les ordres sont simulés immédiatement à prix fixes ; aucun n’est transmis à un courtier.",
      "Las órdenes se simulan al instante con precios fijos; ninguna llega a un corredor.",
      "As ordens são simuladas imediatamente com preços fixos; nenhuma chega a uma corretora.",
    ],
  "Showing up to the latest 500 messages.": [
    "Affichage des 500 derniers messages au maximum.",
    "Se muestran hasta los últimos 500 mensajes.",
    "Exibindo até as últimas 500 mensagens.",
  ],
  "Email verification, password recovery, MFA and live payment settings are not connected.":
    [
      "La vérification par e-mail, la récupération du mot de passe, l’authentification multifacteur et les paiements réels ne sont pas connectés.",
      "La verificación por correo, recuperación de contraseña, MFA y pagos reales no están conectados.",
      "Verificação por e-mail, recuperação de senha, MFA e pagamentos reais não estão conectados.",
    ],
  "No demo activity.": [
    "Aucune activité fictive.",
    "Sin actividad de prueba.",
    "Sem atividade de demonstração.",
  ],
  "No demo allocations.": [
    "Aucune allocation fictive.",
    "Sin asignaciones de prueba.",
    "Sem alocações de demonstração.",
  ],
  "No demo service labels.": [
    "Aucune étiquette de service fictif.",
    "Sin etiquetas de servicios de prueba.",
    "Sem etiquetas de serviços de demonstração.",
  ],
  "No account audit events.": [
    "Aucun événement d’audit.",
    "Sin eventos de auditoría.",
    "Sem eventos de auditoria.",
  ],
  Account: ["Compte", "Cuenta", "Conta"],
  Event: ["Événement", "Evento", "Evento"],
  "Edit demo product": [
    "Modifier le produit fictif",
    "Editar producto de prueba",
    "Editar produto de demonstração",
  ],
  "Products are fictional and must not promise real returns or services.": [
    "Les produits sont fictifs et ne doivent pas promettre de rendements ou services réels.",
    "Los productos son ficticios y no deben prometer rendimientos ni servicios reales.",
    "Os produtos são fictícios e não devem prometer retornos ou serviços reais.",
  ],
  Name: ["Nom", "Nombre", "Nome"],
  Description: ["Description", "Descripción", "Descrição"],
  Active: ["Actif", "Activo", "Ativo"],
  Add: ["Ajouter", "Añadir", "Adicionar"],
  "demo product": [
    "un produit fictif",
    "producto de prueba",
    "produto de demonstração",
  ],
  investing: ["investissement", "inversiones", "investimentos"],
  "copy-trading": ["copie de trading", "trading de copia", "copy trading"],
  mining: ["minage", "minería", "mineração"],
  "real-estate": ["immobilier", "bienes raíces", "imóveis"],
  stake: ["staking", "staking", "staking"],
  signals: ["signaux", "señales", "sinais"],
  subscribe: ["abonnement", "suscripción", "assinatura"],
};
export function translate(text: string, language: Language): string {
  if (language === "en") return text;
  let row = Object.prototype.hasOwnProperty.call(rows, text)
    ? rows[text]
    : undefined;
  return row ? row[language === "fr" ? 0 : language === "es" ? 1 : 2] : text;
}

export function confirmTranslated(message: string): boolean {
  let language: Language = "en";
  if (
    typeof document !== "undefined" &&
    ["fr", "es", "pt"].includes(document.documentElement.lang)
  )
    language = document.documentElement.lang as Language;
  return window.confirm(translate(message, language));
}
