(function () {
  const T = window.TSP;
  const M = T.MUSCLES = {
    quad: { name: "Oberschenkel vorne (Quadrizeps)", sides: true,
      info: "Bremst bei jedem Schritt das Knie und trägt dich bergauf. Bergab arbeitet er exzentrisch und macht den größten Teil des Muskelkaters nach langen Läufen.",
      need: "Hoch. Bei 500 km mit Bergab-Passagen ermüdet er früh.", train: "Kniebeuge, Ausfallschritt, Leg Extension" },
    hamstring: { name: "Oberschenkel hinten (Hamstrings)", sides: true,
      info: "Streckt die Hüfte, bremst das schwingende Bein kurz vor dem Aufsetzen und schützt so das Knie. Der Hamstring ist beim Laufen der Muskel, der bei Tempo am häufigsten zerrt.",
      need: "Sehr hoch. Er arbeitet bei jedem Schritt, auch beim zügigen Gehen.", train: "Kreuzheben, Beinbeuger (Absenken langsam), einbeinige Brücke" },
    gesaess: { name: "Gesäß (Gluteus maximus)", sides: true,
      info: "Größter Streckmuskel der Hüfte. Bei müden Beinen übernimmt sonst der Hamstring Arbeit, die er nicht leisten soll.",
      need: "Sehr hoch. Ein starkes Gesäß entlastet Hamstring und unteren Rücken.", train: "Kniebeuge, Kreuzheben, Ausfallschritt, Brücke" },
    huefte: { name: "Hüfte seitlich und vorne (Gluteus medius, Hüftbeuger)", sides: true,
      info: "Der seitliche Gesäßmuskel hält das Becken im Einbeinstand gerade. Die Hüftbeuger heben das Bein nach vorn.",
      need: "Hoch. Sinkt das Becken, wandert die Last in Knie und Hüfte.", train: "Side Plank, Ausfallschritt, Side Hops" },
    adduktoren: { name: "Oberschenkel innen (Adduktoren)", sides: true,
      info: "Stabilisieren Becken und Knie in der Standphase.",
      need: "Mittel. Wichtig bei langen Tagen und Unebenheiten.", train: "Side Hops, Ausfallschritt" },
    waden: { name: "Wade (Gastrocnemius)", sides: true,
      info: "Federt mit der Achillessehne jeden Schritt ab und gibt Vortrieb.",
      need: "Hoch. Gerade Waden und Achillessehne sind bei Mehrtages-Läufen belastet.", train: "Wadenheben mit gestrecktem Knie, Pogo Hops" },
    soleus: { name: "Tiefe Wade (Soleus)", sides: true,
      info: "Liegt unter dem Gastrocnemius und leistet bei langen, langsamen Läufen und beim Gehen die Hauptarbeit.",
      need: "Sehr hoch bei TSP, wegen vieler Stunden Gehen und lockeren Laufens.", train: "Wadenheben mit gebeugtem Knie" },
    tibialis: { name: "Schienbeinmuskel (Tibialis anterior)", sides: true,
      info: "Hebt den Fußrücken und kontrolliert das Aufsetzen. Wird bei vielen Kilometern auf Asphalt und bergab oft unterschätzt.",
      need: "Mittel bis hoch. Überlastung zeigt sich als Ziehen vorne am Schienbein.", train: "Pogo Hops, Zehenheben an der Wand" },
    fuss: { name: "Fuß und Sprunggelenk", sides: true,
      info: "Die kleinen Fußmuskeln und das Sprunggelenk tragen das ganze Gewicht und halten das Fußgewölbe.",
      need: "Hoch. Blasen und Fußprobleme beenden mehr Ultras als Muskeln.", train: "Side Hops, Pogo Hops, barfuß gehen auf weichem Boden" },
    knie: { name: "Knie", sides: true,
      info: "Das Knie ist ein Gelenk, kein Muskel. Es wird von Quadrizeps, Hamstring und Hüfte geschützt.",
      need: "Dein Schutz sind die Muskeln darum herum.", train: "Kniebeuge, Ausfallschritt, Beinbeuger" },
    bauch: { name: "Bauch und Rumpf", sides: false,
      info: "Hält Becken und Brustkorb stabil. Nach Stunden verhindert er, dass die Haltung zusammensinkt.",
      need: "Hoch für Haltung und Effizienz.", train: "Plank, Side Plank" },
    ruecken: { name: "Unterer Rücken", sides: false,
      info: "Richtet die Wirbelsäule auf und überträgt Kraft zwischen Beinen und Oberkörper.",
      need: "Hoch. Müde Rumpfmuskeln führen zu Hohlkreuz und Beckenkippung.", train: "Kreuzheben, Plank" },
    obererruecken: { name: "Oberer Rücken und Schulterblätter", sides: false,
      info: "Hält die Schultern offen und die Brust frei. Hilft beim Atmen und beim Armschwung.",
      need: "Mittel. Wichtig für Haltung nach vielen Stunden.", train: "Latzug, Klimmzüge, Rudern" },
    schulter: { name: "Schulter", sides: true,
      info: "Trägt die Arme, hilft beim Armschwung und beim Tragen von Ausrüstung.",
      need: "Mittel.", train: "Military Press" },
    unterarm: { name: "Unterarm und Hand", sides: true, info: "Greifen und Handgelenk. Beim Laufen lockere Arme, bei Stöcken und Weste relevanter.", need: "Gering bis mittel.", train: "Klimmzüge, Rudern" },
    sonst: { name: "Weitere Muskeln", sides: true, info: "Kopf, Hals, tiefe Rumpf- und Detailmuskeln.", need: "Für das Laufen von untergeordneter Bedeutung.", train: "kein gezieltes Training nötig" },
    oberarm: { name: "Oberarm", sides: true,
      info: "Beugt den Arm im Laufschritt. Sonst kaum limitierend.",
      need: "Gering.", train: "Rudern, Klimmzüge" }
  };
  const mine = (kw, side, d) => T.mentions(kw, side, d || 21);
  // Persönlicher Hinweis. Nur belegte Angaben aus Sheet und Test. [BESTÄTIGT] = von Eugen so gesagt.
  T.personal = function (id, side) {
    const last = T.lastTest && T.lastTest(), out = [];
    const sd = side === "l" ? "links" : side === "r" ? "rechts" : "";
    if (id === "hamstring") {
      if (side === "r") out.push("Rechts: laut deinen Angaben die stärkere Seite. Trotzdem gleich viel Reiz setzen.");
      else out.push("Links ist laut dir dein schwächerer Hamstring. Gleiche Wiederholungen links und rechts, Schwung weglassen und das Absenken langsam machen.");
      const m = mine(/hamstring|oberschenkel hinten|ziehen/i, side || "l", 28);
      if (m.length) out.push("Gemeldet am: " + m.slice(-3).join(", ") + ". Ziehen bei Tempo ist ein Signal, das Tempo rauszunehmen.");
      if (last && last.results && last.results.bruecke) {
        const r = last.results.bruecke, l = +String(r.l || "").replace(",", "."), rr = +String(r.r || "").replace(",", ".");
        if (l && rr) out.push("Dein Brückentest: links " + r.l + ", rechts " + r.r + " (" + Math.round((l - rr) / rr * 100) + " %). Gilt als Verlaufswert, nicht als Maximalkraft.");
      } else out.push("Der Hamstring-Test fehlt noch. Mit ihm bekommt dieser Hinweis Zahlen.");
    } else if (id === "knie") {
      out.push("Im September 2026 trat am dritten Tag Schmerz unterhalb der Kniescheibe auf. Zum Planstart war es beschwerdefrei. [BESTÄTIGT]");
      const m = mine(/knie/i, side, 28); if (m.length) out.push("Knie in Kommentaren oder Check-ins am: " + m.slice(-3).join(", ") + ".");
      out.push("Bei TSP wiederholt sich diese Belastung 6 Tage lang. Bergab-Training bleibt langsam und kontrolliert, bei Schmerz sofort abbrechen.");
    } else if (id === "quad") out.push("Wichtig für Bergab und für dein Knie (September-Beschwerde). Leg Extension und Kniebeuge saubere Technik, Ausfallschritt mit Knie über dem Fuß.");
    else if (id === "gesaess") out.push("Gesäß und Hamstring teilen sich die Hüftstreckung. Ein schwächerer linker Hamstring wird oft vom Gesäß mitkompensiert. Das ist eine Hypothese, kein Befund.");
    else if (id === "soleus" || id === "waden") out.push("TSP heißt viele Stunden gehen und locker laufen. Das trifft den Soleus am stärksten. Die Waden sind in deinem Kraftplan abgedeckt, Kraft B bringt den Soleus.");
    else if (id === "huefte") out.push("Im Juli trat ein Nerv an der Hüfte auf (aus deinem Log, historisch). Seitliche Hüftkraft stützt das Becken. Bei Wiederkehr zum Physio.");
    else if (id === "fuss") out.push("Schuhe, Socken und Blasenmanagement sind noch offen (Projektpunkt 5). Bei den Longruns Fußprobleme mitprotokollieren.");
    else if (id === "bauch" || id === "ruecken") out.push("Rumpf trägt dich in Stunde 30. Plank und Side Plank sind im Plan, auch an müden Tagen kurz machbar.");
    else out.push("Kein persönlicher Befund bekannt. Allgemein gilt der Hinweis oben.");
    return out;
  };

  // ---------- Einzelne Muskeln: Zuordnung der Meshes des BodyParts3D/Z-Anatomy-Modells ----------
  // re: Muster auf den englischen Meshnamen (ohne "left"/"right"). Reihenfolge zählt, der erste Treffer gewinnt.
  const E = (id, n, g, c, re, i) => ({ id, n, g, c, re, i });
  T.ENTRIES = [
    E("rectus-femoris", "Gerader Oberschenkelmuskel (Rectus femoris)", "quad", "vorne", /rectus femoris/, "Streckt das Knie und beugt die Hüfte. Als einziger Quadrizepskopf arbeitet er über zwei Gelenke und ermüdet beim Bergablaufen früh."),
    E("vastus-lateralis", "Äußerer Oberschenkelmuskel (Vastus lateralis)", "quad", "vorne", /vastus lateralis/, "Größter Teil des Quadrizeps. Bremst beim Aufsetzen und trägt bei jedem Bergauf-Schritt."),
    E("vastus-medialis", "Innerer Oberschenkelmuskel (Vastus medialis)", "quad", "vorne", /vastus medialis/, "Tropfenförmig über dem inneren Knie. Hält die Kniescheibe in der Spur, wichtig bei deinem Knie."),
    E("vastus-intermedius", "Mittlerer Oberschenkelmuskel (Vastus intermedius)", "quad", "vorne", /vastus intermedius/, "Liegt unter dem geraden Muskel direkt am Knochen und streckt das Knie."),
    E("iliotibial", "Tractus iliotibialis (Außenband des Oberschenkels)", "huefte", "vorne", /iliotibial/, "Sehnenband an der Außenseite des Oberschenkels. Stabilisiert Hüfte und Knie. Reizungen zeigen sich als Schmerz außen am Knie."),
    E("sartorius", "Schneidermuskel (Sartorius)", "huefte", "vorne", /sartorius/, "Längster Muskel des Körpers. Hebt das Bein nach vorn und dreht es leicht, hilft beim Schwingen."),
    E("tfl", "Oberschenkelspanner (Tensor fasciae latae)", "huefte", "vorne", /tensor fasciae latae/, "Hüftbeuger und Seitenstabilisator, spannt das Band an der Außenseite des Beins."),
    E("iliacus", "Darmbeinmuskel (Iliacus)", "huefte", "vorne", /iliacus/, "Tiefer Hüftbeuger. Hebt das Bein nach vorn, bei jedem Schritt aktiv. Verkürzt bei viel Sitzen."),
    E("psoas", "Großer Lendenmuskel (Psoas major)", "huefte", "vorne", /psoas major/, "Tiefer Hüftbeuger, verbindet Lendenwirbelsäule und Oberschenkel. Zieht bei Müdigkeit ins Hohlkreuz."),
    E("bizeps-femoris", "Zweiköpfiger Oberschenkelmuskel (Biceps femoris)", "hamstring", "hinten", /biceps femoris/, "Äußerer Hamstring. Bremst das nach vorn schwingende Bein vor dem Aufsetzen. Hier entstehen die meisten Zerrungen."),
    E("semitendinosus", "Plattsehnenmuskel (Semitendinosus)", "hamstring", "hinten", /semitendinosus/, "Innerer Hamstring mit langer Sehne. Streckt mit dem Gesäß die Hüfte und beugt das Knie."),
    E("semimembranosus", "Halbhautmuskel (Semimembranosus)", "hamstring", "hinten", /semimembranosus/, "Tiefer innerer Hamstring. Arbeitet zusammen mit Semitendinosus und Biceps femoris."),
    E("gluteus-maximus", "Großer Gesäßmuskel (Gluteus maximus)", "gesaess", "hinten", /gluteus maximus/, "Größter Muskel des Körpers. Streckt die Hüfte kraftvoll bergauf und beim Aufstehen."),
    E("gluteus-medius", "Mittlerer Gesäßmuskel (Gluteus medius)", "huefte", "becken", /gluteus medius/, "Hält das Becken im Einbeinstand waagerecht. Schwach: Becken sinkt, Knie knickt nach innen."),
    E("gluteus-minimus", "Kleiner Gesäßmuskel (Gluteus minimus)", "huefte", "becken", /gluteus minimus/, "Liegt unter dem mittleren Gesäßmuskel und stabilisiert gemeinsam mit ihm das Becken."),
    E("hueftrotatoren", "Tiefe Hüftrotatoren (Piriformis und andere)", "huefte", "becken", /piriformis|gemell|obturator|quadratus femoris/, "Kleine tiefe Muskeln, die den Oberschenkel in der Hüfte halten und drehen. Der Ischiasnerv verläuft direkt daneben."),
    E("adduktoren", "Adduktoren (Oberschenkel innen)", "adduktoren", "becken", /adductor (longus|brevis|magnus|minimus)(?! hallucis)/, "Ziehen das Bein zur Mitte und stabilisieren Becken und Knie in der Standphase."),
    E("popliteus", "Kniekehlenmuskel (Popliteus)", "knie", "vorne", /popliteus/, "Kleiner Muskel in der Kniekehle. Entriegelt das gestreckte Knie und stabilisiert es beim Bergablaufen. Relevant für dein Knie."),
    E("gracilis", "Schlanker Muskel (Gracilis) und Pectineus", "adduktoren", "becken", /gracilis|pectineus/, "Innenseite des Oberschenkels, hilft beim Stabilisieren des Beins und beim Beugen der Hüfte."),
    E("gastrocnemius", "Zwillingswadenmuskel (Gastrocnemius)", "waden", "fuss", /gastrocnemius|plantaris/, "Federt mit der Achillessehne jeden Schritt ab und gibt Vortrieb. Arbeitet bei gestrecktem Knie."),
    E("soleus", "Schollenmuskel (Soleus)", "soleus", "fuss", /soleus/, "Liegt unter dem Gastrocnemius. Leistet bei langem, langsamem Laufen und Gehen die meiste Arbeit."),
    E("achilles", "Achillessehne (Tendo calcaneus)", "soleus", "fuss", /calcaneal tendon/, "Stärkste Sehne des Körpers. Speichert Energie wie eine Feder. Reagiert auf zu schnelle Steigerung des Umfangs."),
    E("tibialis-anterior", "Vorderer Schienbeinmuskel (Tibialis anterior)", "tibialis", "fuss", /tibialis anterior/, "Hebt den Fußrücken und kontrolliert das Aufsetzen. Bergab arbeitet er stark."),
    E("tibialis-posterior", "Hinterer Schienbeinmuskel (Tibialis posterior)", "tibialis", "fuss", /tibialis posterior/, "Stützt das Fußgewölbe von innen. Überlastung zeigt sich als Schmerz an der Schienbeininnenkante."),
    E("fibularis", "Wadenbeinmuskeln (Fibularis)", "tibialis", "fuss", /fibularis|peroneus/, "Stabilisieren das Sprunggelenk seitlich. Wichtig auf unebenem Boden."),
    E("zehenmuskeln-lang", "Lange Zehenmuskeln (Extensoren und Flexoren)", "tibialis", "fuss", /extensor digitorum longus|extensor hallucis longus|flexor digitorum longus|flexor hallucis longus/, "Bewegen die Zehen und stabilisieren den Fuß beim Abdruck."),
    E("fussmuskeln", "Fußmuskeln und Fußgewölbe", "fuss", "fuss", /of foot|of (left|right) foot|abductor hallucis|flexor digitorum brevis|flexor hallucis brevis|extensor (digitorum|hallucis) brevis|plantar|quadratus plantae|adductor hallucis|long plantar/, "Das Fußgewölbe trägt das gesamte Gewicht. Blasen und Fußprobleme beenden mehr Ultras als Muskeln."),
    E("rectus-abdominis", "Gerader Bauchmuskel (Rectus abdominis)", "bauch", "becken", /rectus abdominis/, "Beugt den Rumpf und hält den Brustkorb gegen das Becken. Bei Müdigkeit verhindert er das Hohlkreuz."),
    E("obliquus-externus", "Äußerer schräger Bauchmuskel (Obliquus externus)", "bauch", "becken", /external oblique/, "Dreht und stabilisiert den Rumpf. Gibt dem Armschwung ein festes Gegenstück."),
    E("obliquus-internus", "Innerer schräger Bauchmuskel (Obliquus internus)", "bauch", "becken", /internal oblique/, "Liegt unter dem äußeren Schrägen und arbeitet mit ihm als Rumpfdreher."),
    E("transversus", "Querer Bauchmuskel (Transversus abdominis)", "bauch", "becken", /transversus abdominis/, "Tiefster Bauchmuskel, wirkt wie ein Korsett um den Rumpf."),
    E("quadratus-lumborum", "Viereckiger Lendenmuskel (Quadratus lumborum)", "ruecken", "becken", /quadratus lumborum/, "Verbindet Becken und Rippen seitlich. Hält den Rumpf im Einbeinstand."),
    E("erector", "Rückenstrecker (Erector spinae)", "ruecken", "hinten", /iliocostalis|longissimus (thoracis|cervicis|capitis)|spinalis/, "Richtet die Wirbelsäule auf, verbindet Becken und Oberkörper. Nach Stunden hält er deine Haltung."),
    E("multifidus", "Vielgeteilter Rückenmuskel (Multifidus)", "ruecken", "hinten", /multifidus|interspinalis|intertransversarius/, "Tiefe kurze Rückenmuskeln, die einzelne Wirbel stabilisieren."),
    E("latissimus", "Breiter Rückenmuskel (Latissimus dorsi)", "obererruecken", "arme", /latissimus dorsi/, "Verbindet Arm und Becken über den Rücken. Unterstützt den Armschwung und stabilisiert beim Bergablaufen."),
    E("trapezius", "Kapuzenmuskel (Trapezius)", "obererruecken", "arme", /trapezius/, "Hält die Schulterblätter und den Kopf. Verspannt bei Stunden mit Rucksack oder Weste."),
    E("rhomboid", "Rautenmuskeln (Rhomboideus)", "obererruecken", "arme", /rhomboid/, "Ziehen die Schulterblätter zusammen und halten die Brust offen."),
    E("teres-rotatoren", "Rotatorenmanschette und Teres", "obererruecken", "arme", /teres (major|minor)|infraspinatus|supraspinatus/, "Halten den Oberarmkopf in der Schulterpfanne und stabilisieren die Schulter."),
    E("levator-scapulae", "Schulterblattheber (Levator scapulae)", "obererruecken", "arme", /levator scapulae/, "Hebt das Schulterblatt. Verspannt bei Stress und langem Gehen mit Gepäck."),
    E("serratus", "Sägezahnmuskeln (Serratus)", "obererruecken", "arme", /serratus/, "Halten das Schulterblatt am Brustkorb und helfen beim Atmen."),
    E("deltoideus", "Deltamuskel (Deltoideus)", "schulter", "arme", /deltoid/, "Hebt den Arm. Beim Laufen ein ruhiger Mitarbeiter, trägt aber Ausrüstung."),
    E("pectoralis", "Großer Brustmuskel (Pectoralis major)", "schulter", "arme", /pectoralis (major|minor)/, "Zieht den Arm nach vorn. Beim Laufen eher begleitend."),
    E("subscapularis", "Unterschulterblattmuskel (Subscapularis)", "schulter", "arme", /subscapularis/, "Tiefer Schultermuskel an der Innenseite des Schulterblatts."),
    E("biceps-brachii", "Zweiköpfiger Armmuskel (Biceps brachii)", "oberarm", "arme", /biceps brachii/, "Beugt den Ellbogen im Laufschritt."),
    E("triceps-brachii", "Dreiköpfiger Armmuskel (Triceps brachii)", "oberarm", "arme", /triceps brachii/, "Streckt den Ellbogen und stabilisiert den Arm beim Schwung."),
    E("brachialis", "Oberarmmuskel (Brachialis) und Coracobrachialis", "oberarm", "arme", /brachialis|coracobrachialis/, "Beugen den Ellbogen. Starke Helfer des Bizeps."),
    E("unterarm", "Unterarm- und Handmuskeln", "unterarm", "arme", /carpi|pollicis|pronator|supinator|brachioradialis|anconeus|indicis|digiti minimi|digitorum|lumbrical|interosse(?!ous membrane of leg)|flexor retinaculum|palmaris|opponens|hand/, "Halten Griff und Handgelenk. Beim Laufen wenig limitierend, bei Stöcken und Weste relevanter.")
  ];
  T.MUSC = T.ENTRIES;
  T.EXTRA = {};
  T.muscById = id => T.ENTRIES.find(m => m.id === id) || T.EXTRA[id];
  // Meshname -> Eintrag, Seite. Nicht zugeordnete Meshes werden als eigene Einträge der Gruppe "sonst" geführt.
  T.matchMesh = function (name) {
    const side = /\bleft\b/.test(name) ? "l" : /\bright\b/.test(name) ? "r" : null;
    const base = name.replace(/\b(left|right)\b ?/g, "").replace(/ \(\d+\)$/, "").replace(/\s+/g, " ").trim().toLowerCase();
    const e = T.ENTRIES.find(x => x.re.test(base));
    if (e) return { entry: e, side };
    const id = "x:" + base.replace(/[^a-z0-9]+/g, "-");
    if (!T.EXTRA[id]) T.EXTRA[id] = { id, n: base.charAt(0).toUpperCase() + base.slice(1) + " (englischer Name im Modell)", g: "sonst", c: null, i: "Kleiner oder tiefer Muskel, für das Laufen von untergeordneter Bedeutung." };
    return { entry: T.EXTRA[id], side };
  };
  T.CHAINS = {
    hinten: { name: "Hintere Kette (Hüftstreckung)", color: 0xb5524a, g: ["hamstring", "gesaess"],
      text: "Gesäß, Hamstrings und Rückenstrecker strecken gemeinsam die Hüfte und tragen dich nach vorn. Sie sind eine Kette: Ist ein Glied schwach (bei dir der linke Hamstring), bekommen die anderen mehr Last. Deshalb nicht einzeln trainieren.",
      train: "Kreuzheben, einbeinige Brücke, Beinbeuger, Kniebeuge" },
    vorne: { name: "Vordere Beinkette (Knie und Hüftbeuger)", color: 0xc9694f, g: ["knie", "quad"],
      text: "Quadrizeps, Hüftbeuger und Kniescheibe bremsen bergab und heben das Bein. Ein ermüdeter Quadrizeps gibt das Knie schutzlos an die Kniescheibe weiter. Deshalb zählt hier die Technik im Bergablaufen genauso wie die Kraft.",
      train: "Kniebeuge, Ausfallschritt, Leg Extension" },
    fuss: { name: "Fuß-Feder-Kette (Wade, Sehne, Fuß)", color: 0xd08a62, g: ["soleus", "fuss"],
      text: "Gastrocnemius, Soleus, Achillessehne, Schienbeinmuskel und Fußgewölbe federn gemeinsam jeden Schritt. Die Sehne teilt die Last mit der Wade. Mehrtageslast trifft diese Kette zuerst.",
      train: "Wadenheben gestreckt und gebeugt, Pogo Hops, Side Hops" },
    becken: { name: "Becken und Rumpf (Stabilität)", color: 0xa95d52, g: ["huefte", "bauch"],
      text: "Gesäß seitlich, Adduktoren und Bauchmuskeln halten das Becken im Einbeinstand gerade. Sinkt es, fällt das Knie nach innen und die Last wandert in Knie und Hamstring.",
      train: "Side Plank, Plank, Ausfallschritt, Side Hops" },
    arme: { name: "Haltung und Armschwung", color: 0xb86f58, g: ["obererruecken"],
      text: "Rücken, Schulter, Brust und Arme halten den Oberkörper aufrecht und geben dem Schritt das Gegengewicht. Wichtig ab Stunde 30, wenn die Haltung zusammensinkt.",
      train: "Latzug, Klimmzüge, Rudern, Military Press" }
  };
  T.muscById = id => T.MUSC.find(m => m.id === id);
})();
