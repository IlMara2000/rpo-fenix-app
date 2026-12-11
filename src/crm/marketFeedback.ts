/**
 * Problemi segnalati dagli agenti sui gestionali immobiliari, raccolti da
 * recensioni pubbliche (Capterra, Trustpilot, forum immobilio) e, per Area159,
 * dalla verifica fatta durante l'integrazione CYBORG CENS (docs/cyborg-cens-integration.md).
 *
 * Ogni voce collega il problema alla funzione di Fenix che lo copre, così la
 * pagina "Recensioni" è un elenco di lavoro e non un documento passivo.
 */

export type FeedbackTheme =
  | "Import e migrazione"
  | "Portali e annunci"
  | "Incroci e richieste"
  | "Mobile e fuori sede"
  | "Agenda e appuntamenti"
  | "Comunicazione e lead"
  | "Dati e catasto"
  | "Documenti e foto"
  | "Costi e assistenza";

export type FeedbackItem = {
  id: string;
  product: string;
  theme: FeedbackTheme;
  problem: string;
  quote?: string;
  solution: string;
  /** Funzione di Fenix che copre il problema: si apre con un clic. */
  action?: { moduleKey: string; pageKey: string; label: string };
  source?: { label: string; url: string };
  evidence: "recensione" | "forum" | "verifica interna";
  /** "pronto" = coperto oggi; "corso" = coperto in parte, lavoro aperto. */
  status: "pronto" | "corso";
};

export const feedbackItems: FeedbackItem[] = [
  // ---- Area159 / A.R.E.A. 5 -------------------------------------------------
  {
    id: "area-via-civico",
    product: "A.R.E.A. 5 (Area159)",
    theme: "Import e migrazione",
    problem: "Via e Civico sono select collegate per ID: l'indirizzo non si può scrivere in blocco e resta indietro.",
    solution:
      "L'import non scrive l'indirizzo: la colonna resta fuori e la scheda si completa a mano. Codice, titolo, zona, prezzo e proprietario entrano già compilati, e l'anteprima elenca le colonne scartate.",
    action: { moduleKey: "start", pageKey: "start-dashboard", label: "Vedi l'import" },
    evidence: "verifica interna",
    status: "corso",
  },
  {
    id: "area-telefono-email",
    product: "A.R.E.A. 5 (Area159)",
    theme: "Dati e catasto",
    problem: "Telefono ed email non esistono nel censimento: si perdono e vanno reinseriti per ogni contatto.",
    solution:
      "La rubrica Fenix conserva telefono, email e codice fiscale; l'import li collega alla scheda immobile del proprietario. L'anteprima dice cosa resta da verificare.",
    action: { moduleKey: "nominativi", pageKey: "nominativi-elenco", label: "Apri rubrica" },
    evidence: "verifica interna",
    status: "pronto",
  },
  {
    id: "area-paginazione",
    product: "A.R.E.A. 5 (Area159)",
    theme: "Import e migrazione",
    problem: "La compilazione in blocco non avvisa quando i contatti sono su più pagine: si compila solo la prima.",
    solution:
      "L'estensione Fenix (CYBORG CENS) legge la paginazione e avvisa prima di partire; l'anteprima dell'import mostra quante righe e quanti contatti entrano.",
    action: { moduleKey: "start", pageKey: "start-dashboard", label: "Vedi l'import" },
    evidence: "verifica interna",
    status: "pronto",
  },
  {
    id: "area-annulla",
    product: "A.R.E.A. 5 (Area159)",
    theme: "Import e migrazione",
    problem: "La compilazione massiva non si può annullare: un errore resta scritto su tutti i contatti.",
    solution:
      "Prima di ogni scrittura Fenix salva una copia integrale dell'archivio. Il pulsante Annulla riporta i dati a prima dell'import.",
    action: { moduleKey: "utilita", pageKey: "utilita-backup", label: "Apri copie di sicurezza" },
    evidence: "verifica interna",
    status: "pronto",
  },
  {
    id: "area-csv",
    product: "A.R.E.A. 5 (Area159)",
    theme: "Import e migrazione",
    problem: "L'export è testo (CSV/TSV) con BOM, punto e virgola e virgolette: molti gestionali lo leggono storto.",
    solution:
      "Il parser Fenix legge BOM UTF-8 e file windows-1252, riconosce punto e virgola e virgole dentro le virgolette, e mappa le intestazioni italiane.",
    action: { moduleKey: "start", pageKey: "start-dashboard", label: "Apri import Area159" },
    evidence: "verifica interna",
    status: "pronto",
  },
  {
    id: "area-doppioni",
    product: "A.R.E.A. 5 (Area159)",
    theme: "Import e migrazione",
    problem: "Reimportare lo stesso export crea doppioni di immobili e proprietari.",
    solution:
      "L'import lavora per codice: aggiorna la scheda esistente e crea solo i proprietari nuovi. Un secondo import non duplica nulla.",
    action: { moduleKey: "immobili", pageKey: "immobili-tutti", label: "Apri immobili" },
    evidence: "verifica interna",
    status: "pronto",
  },

  // ---- Gestim (Capterra / GetApp) -------------------------------------------
  {
    id: "gestim-lentezza",
    product: "Gestim",
    theme: "Mobile e fuori sede",
    problem: "Il sistema è lento e butta fuori dall'app, soprattutto al primo accesso della giornata.",
    quote: "Sometimes the system is very slow and kicks me out from the app.",
    solution:
      "Fenix parte dal browser, senza app da aggiornare. La sessione resta attiva e l'archivio di lavoro è già sul dispositivo.",
    action: { moduleKey: "start", pageKey: "start-dashboard", label: "Apri Oggi" },
    source: { label: "Capterra — Gestim", url: "https://www.capterra.com/p/10017947/Gestim/reviews" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-foto",
    product: "Gestim",
    theme: "Documenti e foto",
    problem: "Non c'è un modo rapido per caricare foto e video degli appartamenti dal telefono.",
    quote: "Gestim non ha una app per android per caricare velocemente da cellulare le foto e i video degli appartamenti.",
    solution:
      "La scheda immobile si apre dal browser del telefono. Il comando foto per ora segna la scheda come aggiornata: non salva ancora i file.",
    action: { moduleKey: "immobili", pageKey: "immobili-nuovo", label: "Apri scheda immobile" },
    source: { label: "Capterra — Gestim", url: "https://www.capterra.com/p/10017947/Gestim/reviews" },
    evidence: "recensione",
    status: "corso",
  },
  {
    id: "gestim-offline",
    product: "Gestim",
    theme: "Mobile e fuori sede",
    problem: "Il programma non si usa quando manca la linea.",
    quote: "non è possibile utilizzare il programma quando si è off line",
    solution:
      "L'archivio operativo sta sul dispositivo e si consulta senza rete. Riaprire l'app senza linea dipende dalla cache del browser: non c'è ancora un servizio offline dedicato.",
    action: { moduleKey: "utilita", pageKey: "utilita-backup", label: "Apri copie di sicurezza" },
    source: { label: "Capterra — Gestim, pagina 2", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=2" },
    evidence: "recensione",
    status: "corso",
  },
  {
    id: "gestim-perdita",
    product: "Gestim",
    theme: "Dati e catasto",
    problem: "Una scheda lasciata aperta troppo tempo perde il lavoro: non c'è salvataggio automatico.",
    quote: "se si lascia una scheda aperta per troppo tempo e la si riprende ti perde il lavoro fatto",
    solution:
      "Ogni conferma scrive subito nell'archivio locale e nello storico attività. Non si perde la scheda per inattività.",
    action: { moduleKey: "attivita", pageKey: "attivita-elenco", label: "Apri storico" },
    source: { label: "Capterra — Gestim, pagina 3", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=3" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-agenda",
    product: "Gestim",
    theme: "Agenda e appuntamenti",
    problem: "L'agenda a volte non memorizza gli appuntamenti inseriti da cellulare.",
    quote: "a volte non memorizza gli appuntamenti",
    solution:
      "Agenda e attività usano lo stesso archivio: l'appuntamento salvato compare in calendario e nello storico, senza doppio inserimento.",
    action: { moduleKey: "agenda", pageKey: "agenda-calendario", label: "Apri agenda" },
    source: { label: "Capterra — Gestim, pagina 4", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=4" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-incroci",
    product: "Gestim",
    theme: "Incroci e richieste",
    problem: "Gli incroci immobile/cliente sono imprecisi: proposte sbagliate e tempo perso.",
    quote: "Gli incroci immobile/cliente non sono molto accurati",
    solution:
      "La richiesta tiene zona, budget, tipologia, vani e tipo di contratto. Il matching parte da quei campi, non dal testo libero.",
    action: { moduleKey: "richieste", pageKey: "richieste-matching", label: "Apri matching" },
    source: { label: "Capterra — Gestim, pagina 2", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=2" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-filtri",
    product: "Gestim",
    theme: "Incroci e richieste",
    problem: "Nell'incrocio non si può scegliere il tipo di contratto: escono affitti tra le vendite.",
    quote: "non poter selezionare la tipologia del contratto nella ricerca (incrocio) con i richiedenti",
    solution:
      "Ogni immobile ha il tipo contratto; il matching lo confronta con la richiesta e non propone un affitto a chi cerca una vendita.",
    action: { moduleKey: "richieste", pageKey: "richieste-elenco", label: "Apri richieste" },
    source: { label: "Capterra — Gestim, pagina 4", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=4" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-piani",
    product: "Gestim",
    theme: "Costi e assistenza",
    problem: "Gli incroci automatici ci sono solo nei piani più costosi.",
    quote: "l'invio automatico degli incroci via email è disponibile nelle versioni Platinum e Enterprise",
    solution:
      "In Fenix l'incrocio è una funzione base: nessun piano, nessun modulo da comprare a parte.",
    action: { moduleKey: "richieste", pageKey: "richieste-matching", label: "Apri matching" },
    source: { label: "Capterra — Gestim, pagina 5", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=5" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-categorie",
    product: "Gestim",
    theme: "Portali e annunci",
    problem: "Le categorie del gestionale non corrispondono a quelle dei portali: annunci nel reparto sbagliato.",
    quote: "difficoltà nell'abbinamento delle categorie di immobili presenti su Gestim e quelle che vengono recepite dai portali",
    solution:
      "La matrice portali segna, immobile per immobile, su quali siti l'annuncio è stato inviato e cosa è «Da aggiornare». La corrispondenza delle categorie con il portale resta da controllare a mano.",
    action: { moduleKey: "utilita", pageKey: "utilita-portali", label: "Apri matrice portali" },
    source: { label: "Capterra — Gestim, pagina 3", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=3" },
    evidence: "recensione",
    status: "corso",
  },
  {
    id: "gestim-flussi",
    product: "Gestim",
    theme: "Portali e annunci",
    problem: "Alcuni portali non attivano il flusso dati e gli annunci non arrivano online.",
    quote: "il mancato invio di flusso dati immobili su immobiliare.it e Luxury Estate",
    solution:
      "Fenix esporta un file JSON con gli immobili da pubblicare e non dipende dal flusso di un solo portale. Non c'è ancora un invio separato per ogni sito.",
    action: { moduleKey: "pubblicita", pageKey: "pubblicita-portali", label: "Apri pubblicità" },
    source: { label: "Capterra — Gestim, pagina 3", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=3" },
    evidence: "recensione",
    status: "corso",
  },
  {
    id: "gestim-pubblicazione",
    product: "Gestim",
    theme: "Portali e annunci",
    problem: "La pubblicazione è macchinosa: troppi passaggi per mettere online un immobile.",
    quote: "L'inserimento degli annunci ai siti e portali è un po' troppo articolata",
    solution:
      "Dalla matrice portali si segnano i siti pubblicati; l'esito passa a «Da aggiornare» quando la scheda cambia dopo l'invio.",
    action: { moduleKey: "immobili", pageKey: "immobili-tutti", label: "Apri immobili" },
    source: { label: "Capterra — Gestim, pagina 2", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=2" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-campi",
    product: "Gestim",
    theme: "Dati e catasto",
    problem: "I campi sono troppo stretti e la scheda immobile è difficile da navigare.",
    quote: "Scheda immobile da migliorare, difficoltà di trovare velocemente le varie voci",
    solution:
      "La scheda è divisa in blocchi richiudibili (dati, caratteristiche, proprietario). Se manca un campo, il form lo dice e apre il blocco giusto.",
    action: { moduleKey: "immobili", pageKey: "immobili-nuovo", label: "Apri nuova scheda" },
    source: { label: "Capterra — Gestim, pagina 3", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=3" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-ricerca",
    product: "Gestim",
    theme: "Dati e catasto",
    problem: "La ricerca in archivio è problematica: non si trova l'immobile giusto.",
    quote: "Ricercare gli immobili in archivio può essere problematico",
    solution:
      "La ricerca globale cerca per nome, telefono, email, codice fiscale, codice immobile, titolo, zona, proprietario e richieste, e porta alla scheda.",
    action: { moduleKey: "immobili", pageKey: "immobili-tutti", label: "Apri archivio" },
    source: { label: "Capterra — Gestim, pagina 4", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=4" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-catasto",
    product: "Gestim",
    theme: "Dati e catasto",
    problem: "La parte catastale del database è incompleta.",
    quote: "la parte del catasto è incompleta",
    solution:
      "Foglio, particella, subalterno, categoria e vani stanno nella scheda e nel censimento, con la stessa chiave di ricerca.",
    action: { moduleKey: "censimento", pageKey: "censimento-immobili", label: "Apri censimento" },
    source: { label: "GetApp — Gestim", url: "https://www.getapp.co.uk/software/2072361/gestim" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-export",
    product: "Gestim",
    theme: "Dati e catasto",
    problem: "Manca un modo semplice per usare i dati fuori dal gestionale: schede, report, personalizzazioni.",
    quote: "Manca una implementazione user-friendly per utilizzare i dati esternamente",
    solution:
      "Fenix esporta l'archivio in JSON, prepara il file degli immobili da pubblicare e stampa l'elenco filtrato. I dati restano tuoi.",
    action: { moduleKey: "utilita", pageKey: "utilita-backup", label: "Apri esportazione" },
    source: { label: "Capterra — Gestim, pagina 2", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=2" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "gestim-email",
    product: "Gestim",
    theme: "Comunicazione e lead",
    problem: "Le liste per le email si creano a fatica e i messaggi non arrivano subito.",
    quote: "non sono riuscita a creare una mailing list",
    solution:
      "I contatti pubblicitari hanno provenienza, stato e prossimo passo: la lista di lavoro è già segmentata. L'invio massivo resta da completare.",
    action: { moduleKey: "contattiPubblicita", pageKey: "contatti-p-elenco", label: "Apri contatti P." },
    source: { label: "Software Advice — Gestim", url: "https://www.softwareadvice.com/real-estate-agency/gestim-profile/reviews" },
    evidence: "recensione",
    status: "corso",
  },
  {
    id: "gestim-whatsapp",
    product: "Gestim",
    theme: "Comunicazione e lead",
    problem: "Non si possono inviare messaggi da WhatsApp o Telegram direttamente dal gestionale.",
    quote: "non è ancora configurata la possibilità di inviare messaggi a WhatsApp e Telegram",
    solution:
      "Il numero è nella scheda e nella rubrica. L'invio tracciato da WhatsApp e Telegram non c'è ancora.",
    action: { moduleKey: "nominativi", pageKey: "nominativi-elenco", label: "Apri rubrica" },
    source: { label: "Capterra — Gestim, pagina 5", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=5" },
    evidence: "recensione",
    status: "corso",
  },
  {
    id: "gestim-costo",
    product: "Gestim",
    theme: "Costi e assistenza",
    problem: "Gestionale e sito insieme costano troppo per un'agenzia piccola.",
    quote: "troppo oneroso avere sia gestionale che sito personale",
    solution:
      "Fenix riunisce sito di accesso, strumenti e gestionale in un unico ambiente, con un solo account.",
    action: { moduleKey: "start", pageKey: "start-dashboard", label: "Apri Oggi" },
    source: { label: "Capterra — Gestim, pagina 4", url: "https://www.capterra.com/p/10017947/Gestim/reviews?page=4" },
    evidence: "recensione",
    status: "pronto",
  },

  // ---- Getrix / Immobiliare.it (forum agenti) --------------------------------
  {
    id: "getrix-bundling",
    product: "Getrix (Immobiliare.it)",
    theme: "Costi e assistenza",
    problem: "Il gestionale è legato al contratto del portale: se lo togli, il portale non sconta.",
    quote: "Immobiliare ci obbliga ad avere e pagare il suo gestionale anche se non ci interessa",
    solution:
      "Fenix non è legato a un portale: l'archivio si esporta in JSON e la matrice portali registra gli invii sito per sito.",
    action: { moduleKey: "utilita", pageKey: "utilita-portali", label: "Apri esportazioni" },
    source: { label: "immobilio — costi portali", url: "https://www.immobilio.it/threads/immobiliare-it-ha-aumentato-i-costi-vale-la-pena-rinnovare-il-contratto.14631" },
    evidence: "forum",
    status: "pronto",
  },
  {
    id: "getrix-zone",
    product: "Getrix (Immobiliare.it)",
    theme: "Portali e annunci",
    problem: "Zone e locali non corrispondono tra città: un trilocale a Torino non è un trilocale a Milano.",
    quote: "avere un immobile nella zona sbagliata in un capoluogo è come non averlo pubblicato",
    solution:
      "La zona è un campo della scheda immobile e si usa nella ricerca e negli incroci; la mappa parte dall'indirizzo. La corrispondenza con le zone del portale resta da controllare a mano.",
    action: { moduleKey: "censimento", pageKey: "censimento-zone", label: "Apri zone" },
    source: { label: "immobilio — multi-invio annunci", url: "https://www.immobilio.it/threads/problemi-con-gestionali-che-fanno-multi-invio-di-annunci.19931" },
    evidence: "forum",
    status: "corso",
  },
  {
    id: "getrix-sovrascrittura",
    product: "Getrix (Immobiliare.it)",
    theme: "Portali e annunci",
    problem: "Le correzioni fatte sul portale vengono sovrascritte dal flusso notturno del gestionale.",
    quote: "fanno delle modifiche che puntualmente perdono con l'invio della notte successiva",
    solution:
      "In Fenix l'invio è un'azione esplicita: non c'è un processo notturno che riscrive le schede. Quello che vedi nella scheda è quello che esce.",
    action: { moduleKey: "immobili", pageKey: "immobili-tutti", label: "Apri immobili" },
    source: { label: "immobilio — Getrix, pagina 2", url: "https://www.immobilio.it/threads/getrix-gestionale-di-immobiliare-it-per-agenti-opinioni-e-usabilita.7780/page-2" },
    evidence: "forum",
    status: "pronto",
  },
  {
    id: "getrix-metriche",
    product: "Getrix (Immobiliare.it)",
    theme: "Portali e annunci",
    problem: "Metriche come i \"nascosti\" non si capiscono e non si sa come usarle.",
    quote: "come interpretare i NASCOSTI dentro gestionale immobiliare_pro (GETRIX)???",
    solution:
      "Il cruscotto Fenix usa etichette leggibili (da ricontattare, censimento, obiettivi) e ogni blocco apre la sua lista.",
    action: { moduleKey: "start", pageKey: "start-dashboard", label: "Apri cruscotto" },
    source: { label: "immobilio — metriche Getrix", url: "https://www.immobilio.it/threads/cosa-sono-i-nascosti-nel-gestionale-getrix-immobiliare-pro.47172" },
    evidence: "forum",
    status: "pronto",
  },

  // ---- Wikicasa / You Domus ---------------------------------------------------
  {
    id: "wikicasa-planimetrie",
    product: "Wikicasa",
    theme: "Documenti e foto",
    problem: "Le planimetrie non si caricano o si vedono tagliate: il cliente non capisce la casa.",
    quote: "Molte planimetrie non vengono visualizzate per la loro interezza",
    solution:
      "Fenix ha lo strumento Planimetrie (da JPG a planimetria arredata). La scheda immobile non ha ancora una galleria planimetrie da pubblicare.",
    action: { moduleKey: "immobili", pageKey: "immobili-nuovo", label: "Apri scheda immobile" },
    source: { label: "Trustpilot — Wikicasa", url: "https://it.trustpilot.com/review/wikicasa.it" },
    evidence: "recensione",
    status: "corso",
  },
  {
    id: "wikicasa-login",
    product: "Wikicasa",
    theme: "Costi e assistenza",
    problem: "Accesso e password non funzionano e non c'è un telefono per l'assistenza.",
    quote: "Bisogna rivedere le fasi di accesso che non sono proprio precise",
    solution:
      "Fenix manda il link di recupero password via email con Supabase Auth: dalla pagina di accesso o dal pulsante Cambia password in Preferenze, senza chiedere permessi a un Titolare.",
    action: { moduleKey: "utilita", pageKey: "utilita-preferenze", label: "Apri preferenze" },
    source: { label: "Trustpilot — Wikicasa", url: "https://it.trustpilot.com/review/wikicasa.it" },
    evidence: "recensione",
    status: "pronto",
  },
  {
    id: "youdomus-visure",
    product: "You Domus",
    theme: "Documenti e foto",
    problem: "Visure e planimetrie si pagano a consumo e duplicano servizi che l'Agenzia delle Entrate dà già.",
    quote: "sostanzialmente tutte le funzioni di Youdomus si possono ottenere tramite altri servizi",
    solution:
      "Fenix non rivende visure: nella scheda restano foglio, particella, subalterno e categoria, e la visura si chiede al servizio ufficiale.",
    action: { moduleKey: "censimento", pageKey: "censimento-immobili", label: "Apri censimento" },
    source: { label: "immobilio — You Domus", url: "https://www.immobilio.it/threads/qualcuno-usa-il-software-gestionale-youdomus-per-agenzie-immobiliari.59016" },
    evidence: "forum",
    status: "pronto",
  },
];

export const feedbackThemes = Array.from(new Set(feedbackItems.map((item) => item.theme)));

export const feedbackProducts = Array.from(new Set(feedbackItems.map((item) => item.product)));
