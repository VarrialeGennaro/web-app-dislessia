import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
    ArrowRight,
    /* ArrowUpRight, */
    BookOpen,
    Check,
    ChevronDown,
    CircleHelp,
    Copy,
    Headphones,
    Heart,
    Map,
    Menu,
    MessageCircle,
    Minus,
    Music2,
    Pause,
    Play,
    Plus,
    Puzzle,
    Search,
    Settings,
    Sparkles,
    Square,
    Type,
    Volume2,
    Waves,
    X,
} from "lucide-react";

type FontChoice = "default" | "lexend" | "atkinson" | "andika";
type TextSize = "small" | "medium" | "large";
type BackgroundChoice = "cream" | "sand" | "sage" | "powder";
type TextColorChoice = "graphite" | "brown";
type PyroColor = "coral" | "sky" | "yellow";
type SpeechStatus = "idle" | "playing" | "paused";

type Preferences = {
    font: FontChoice;
    textSize: TextSize;
    background: BackgroundChoice;
    textColor: TextColorChoice;
    pyro: PyroColor;
};

type Game = {
    number: string;
    title: string;
    description: string;
    label: string;
    href: string;
    icon: LucideIcon;
    accent: "blue" | "orange" | "green" | "yellow";
    available: boolean;
};

const STORAGE_KEY = "lumilla-accessibility-preferences";

const defaultPreferences: Preferences = {
    font: "default",
    textSize: "medium",
    background: "cream",
    textColor: "graphite",
    pyro: "coral",
};

const games: Game[] = [
    {
        number: "01",
        title: "Costruisci la parola",
        description:
            "Unisci le sillabe e crea parole nuove, un pezzetto alla volta.",
        label: "Gioca ora",
        href: "/games/costruisci_la_parola/Costruisci_la_parola.html",
        icon: Puzzle,
        accent: "blue",
        available: true,
    },
    {
        number: "02",
        title: "Trova la parola nascosta",
        description:
            "Cerca la parola giusta tra le lettere del mare di Lumylla.",
        label: "Gioca ora",
        href: "/games/game_trova_parola/index.html",
        icon: Search,
        accent: "green",
        available: true,
    },
    {
        number: "03",
        title: "Ascolta e scegli",
        description: "Ascolta con calma e trova la parola che hai sentito.",
        label: "In arrivo",
        href: "#giochi-in-arrivo",
        icon: Headphones,
        accent: "orange",
        available: false,
    },
    {
        number: "04",
        title: "Completa la frase",
        description: "Scegli la parola che dà un senso alla frase di Lypo.",
        label: "In arrivo",
        href: "#giochi-in-arrivo",
        icon: MessageCircle,
        accent: "yellow",
        available: false,
    },
    {
        number: "05",
        title: "Rime tra le bolle",
        description: "Gioca con i suoni e trova le parole che fanno rima.",
        label: "Gioca ora",
        href: "/games/rime_tra_le_bolle/index.html",
        icon: Music2,
        accent: "blue",
        available: true,
    },
    {
        number: "06",
        title: "Coppie di parole",
        description: "Gira le carte e abbina le parole che vanno insieme.",
        label: "Gioca ora",
        href: "/games/coppie_perdute/index.html",
        icon: Copy,
        accent: "green",
        available: true,
    },
    {
        number: "07",
        title: "Rime di conchiglia",
        description:
            "Completa le filastrocche di Rio scegliendo la parola che fa rima.",
        label: "Gioca ora",
        href: "/games/Rime_di_conchiglia_e_correzioni/index.html",
        icon: Waves,
        accent: "orange",
        available: true,
    },
    {
        number: "08",
        title: "L’intruso e gli indizi",
        description:
            "Trova la parola che non c’entra, raccogli gli indizi e risolvi il caso.",
        label: "Gioca ora",
        href: "/games/Nuovi_giochi_intruso_e_indizi/index.html",
        icon: Sparkles,
        accent: "yellow",
        available: true,
    },
];

const backgroundOptions: Array<{
    value: BackgroundChoice;
    label: string;
    hex: string;
}> = [
    { value: "cream", label: "Crema caldo", hex: "#F7F3E8" },
    { value: "sand", label: "Avorio / Sabbia", hex: "#F3EFE2" },
    { value: "sage", label: "Salvia tenue", hex: "#EAF1EB" },
    { value: "powder", label: "Azzurro polvere", hex: "#EBF1F6" },
];

const textOptions: Array<{
    value: TextColorChoice;
    label: string;
    hex: string;
}> = [
    { value: "graphite", label: "Grafite / Grigio antracite", hex: "#23272A" },
    { value: "brown", label: "Marrone scuro caldo", hex: "#2E2924" },
];

const fontOptions: Array<{ value: FontChoice; label: string; detail: string }> =
    [
        {
            value: "default",
            label: "Predefinito",
            detail: "Morbido e familiare",
        },
        { value: "lexend", label: "Lexend", detail: "Ampio e arioso" },
        {
            value: "atkinson",
            label: "Atkinson Hyperlegible",
            detail: "Chiaro e distinto",
        },
        { value: "andika", label: "Andika", detail: "Pensato per leggere" },
    ];

function loadPreferences(): Preferences {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return defaultPreferences;
        return { ...defaultPreferences, ...JSON.parse(stored) } as Preferences;
    } catch {
        return defaultPreferences;
    }
}

function App() {
    const [preferences, setPreferences] =
        useState<Preferences>(loadPreferences);
    const [accessibilityOpen, setAccessibilityOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [speechStatus, setSpeechStatus] = useState<SpeechStatus>("idle");
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    }, [preferences]);

    useEffect(() => {
        const updateVoices = () =>
            setVoices(window.speechSynthesis.getVoices());
        updateVoices();
        window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
        return () => {
            window.speechSynthesis.removeEventListener(
                "voiceschanged",
                updateVoices,
            );
            window.speechSynthesis.cancel();
        };
    }, []);

    useEffect(() => {
        const revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting)
                        entry.target.classList.add("is-visible");
                });
            },
            { threshold: 0.12 },
        );

        document
            .querySelectorAll(".reveal")
            .forEach((element) => revealObserver.observe(element));
        return () => revealObserver.disconnect();
    }, []);

    const pageClassName = useMemo(
        () =>
            `app-shell font-${preferences.font} text-size-${preferences.textSize} background-${preferences.background} text-${preferences.textColor} pyro-${preferences.pyro}`,
        [preferences],
    );

    const updatePreference = <K extends keyof Preferences>(
        key: K,
        value: Preferences[K],
    ) => {
        setPreferences((current) => ({ ...current, [key]: value }));
    };

    const adjustTextSize = (direction: "up" | "down") => {
        const sizes: TextSize[] = ["small", "medium", "large"];
        const currentIndex = sizes.indexOf(preferences.textSize);
        const nextIndex = Math.max(
            0,
            Math.min(
                sizes.length - 1,
                currentIndex + (direction === "up" ? 1 : -1),
            ),
        );
        updatePreference("textSize", sizes[nextIndex]);
    };

    const resetPreferences = () => setPreferences(defaultPreferences);

    const speakPage = () => {
        const readableContent = document
            .querySelector("[data-readable-content]")
            ?.textContent?.trim();
        if (!readableContent) return;

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(readableContent);
        const italianVoice = voices.find((voice) =>
            voice.lang.toLowerCase().startsWith("it"),
        );
        utterance.voice = italianVoice ?? null;
        utterance.lang = "it-IT";
        utterance.rate = 0.86;
        utterance.pitch = 1;
        utterance.onend = () => setSpeechStatus("idle");
        utterance.onerror = () => setSpeechStatus("idle");
        window.speechSynthesis.speak(utterance);
        setSpeechStatus("playing");
    };

    const pauseSpeech = () => {
        if (speechStatus === "playing") {
            window.speechSynthesis.pause();
            setSpeechStatus("paused");
        } else if (speechStatus === "paused") {
            window.speechSynthesis.resume();
            setSpeechStatus("playing");
        }
    };

    const stopSpeech = () => {
        window.speechSynthesis.cancel();
        setSpeechStatus("idle");
    };

    return (
        <div className={pageClassName}>
            <a className="skip-link" href="#contenuto-principale">
                Vai al contenuto
            </a>

            <header className="site-header">
                <div className="page-container header-inner">
                    <a
                        className="brand"
                        href="#inizio"
                        aria-label="Parole in gioco, torna all'inizio"
                    >
                        <span className="brand-mark" aria-hidden="true">
                            <BookOpen size={27} strokeWidth={2.6} />
                        </span>
                        <span className="brand-copy">
                            <strong>Il Regno</strong>
                            <strong>di Lumylla</strong>
                        </span>
                    </a>

                    <button
                        className="mobile-menu-button"
                        type="button"
                        aria-label={
                            mobileMenuOpen ? "Chiudi menu" : "Apri menu"
                        }
                        aria-expanded={mobileMenuOpen}
                        onClick={() => setMobileMenuOpen((open) => !open)}
                    >
                        {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>

                    <nav
                        className={`main-nav ${mobileMenuOpen ? "is-open" : ""}`}
                        aria-label="Navigazione principale"
                    >
                        <a
                            href="#giochi"
                            onClick={() => setMobileMenuOpen(false)}
                        >
                            Giochi
                        </a>
                        <a
                            href="#come-funziona"
                            onClick={() => setMobileMenuOpen(false)}
                        >
                            Come funziona
                        </a>
                        <button
                            className="settings-button"
                            type="button"
                            aria-label="Apri impostazioni di accessibilità"
                            aria-expanded={accessibilityOpen}
                            onClick={() => {
                                setAccessibilityOpen(true);
                                setMobileMenuOpen(false);

                                document
                                    .getElementById("accessibilita")
                                    ?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "start",
                                    });
                            }}
                        >
                            <Settings size={22} strokeWidth={2.5} />
                        </button>
                    </nav>
                </div>
            </header>

            <main id="contenuto-principale" data-readable-content>
                <section
                    className="hero-section page-container reveal"
                    id="inizio"
                    aria-labelledby="hero-title"
                >
                    <div className="hero-copy">
                        <span className="eyebrow">
                            <Sparkles size={15} /> Gioco principale
                        </span>
                        <h1 id="hero-title">
                            L’avventura di <span>Lypo</span>
                        </h1>
                        <p className="hero-lead">
                            Aiuta Lypo a ritrovare gli amici del mare e a
                            illuminare Lumylla.
                        </p>
                        <p className="hero-description">
                            Esplora il villaggio, raccogli gli ingredienti e
                            risolvi gli enigmi senza fretta.
                        </p>
                        <a
                            className="primary-button"
                            href="/games/lavventura_di_lypo/index.html"
                            aria-label="Apri il gioco principale Lumylla"
                        >
                            <Play size={20} fill="currentColor" />
                            Gioca ora
                        </a>
                        <div className="hero-note">
                            <Heart size={16} fill="currentColor" /> Nessun
                            timer. Solo divertimento.
                        </div>
                    </div>

                    <div
                        className="hero-art"
                        aria-label="Lypo esplora il mondo marino di Lumylla"
                        role="img"
                    >
                        <div className="bubble bubble-one">P</div>
                        <div className="bubble bubble-two">C</div>
                        <div className="bubble bubble-three">R</div>
                        <div className="hero-image-window">
                            <img
                                src="/media-generation-concept-landing-pyro-chiara-0-d2fce168-3578-4db7-96e6-3e2cd88dfc25.webp"
                                alt="Il mondo di Lumylla, con il simpatico polpo esploratore del gioco principale"
                            />
                        </div>
                        <div className="hero-art-caption">
                            <Waves size={16} /> Lumylla è piena di sorprese
                        </div>
                    </div>
                </section>

                <section
                    className="accessibility-panel page-container"
                    id="accessibilita"
                    aria-label="Impostazioni di accessibilità"
                >
                    <div className="accessibility-heading">
                        <div className="accessibility-icon">
                            <BookOpen size={23} strokeWidth={2.4} />
                            <Sparkles
                                className="accessibility-icon-sparkle"
                                size={12}
                                strokeWidth={2.6}
                            />
                        </div>
                        <div>
                            <p className="section-kicker">
                                Gioca come preferisci
                            </p>
                            <h2>Strumenti per leggere meglio</h2>
                        </div>
                        <button
                            className="panel-toggle"
                            type="button"
                            onClick={() =>
                                setAccessibilityOpen((open) => !open)
                            }
                            aria-expanded={accessibilityOpen}
                        >
                            {accessibilityOpen
                                ? "Nascondi"
                                : "Mostra impostazioni"}
                            <ChevronDown
                                size={18}
                                className={
                                    accessibilityOpen ? "is-rotated" : ""
                                }
                            />
                        </button>
                    </div>

                    <div
                        className={`accessibility-content ${accessibilityOpen ? "is-open" : ""}`}
                    >
                        <div className="accessibility-group text-size-controls">
                            <div className="group-title">
                                <Type size={18} /> Dimensione del testo
                            </div>
                            <div
                                className="segmented-controls"
                                aria-label="Dimensione del testo"
                            >
                                <button
                                    type="button"
                                    onClick={() => adjustTextSize("down")}
                                    disabled={preferences.textSize === "small"}
                                    aria-label="Riduci il testo"
                                >
                                    <Minus size={17} /> A-
                                </button>
                                <span aria-live="polite">
                                    {preferences.textSize === "small"
                                        ? "Piccolo"
                                        : preferences.textSize === "large"
                                          ? "Grande"
                                          : "Medio"}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => adjustTextSize("up")}
                                    disabled={preferences.textSize === "large"}
                                    aria-label="Aumenta il testo"
                                >
                                    A+ <Plus size={17} />
                                </button>
                            </div>
                        </div>

                        <div className="accessibility-group">
                            <div className="group-title">
                                <BookOpen size={18} /> Font ad alta leggibilità
                            </div>
                            <div className="font-options">
                                {fontOptions.map((option) => (
                                    <button
                                        className={`font-option font-option-${option.value}`}
                                        type="button"
                                        key={option.value}
                                        aria-pressed={
                                            preferences.font === option.value
                                        }
                                        onClick={() =>
                                            updatePreference(
                                                "font",
                                                option.value,
                                            )
                                        }
                                    >
                                        <span>{option.label}</span>
                                        <small>{option.detail}</small>
                                        {preferences.font === option.value && (
                                            <Check size={16} />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="accessibility-group">
                            <div className="group-title">
                                <Waves size={18} /> Sfondo rilassante
                            </div>
                            <div className="swatch-options">
                                {backgroundOptions.map((option) => (
                                    <button
                                        className="swatch-option"
                                        type="button"
                                        key={option.value}
                                        aria-label={`Sfondo ${option.label}`}
                                        aria-pressed={
                                            preferences.background ===
                                            option.value
                                        }
                                        onClick={() =>
                                            updatePreference(
                                                "background",
                                                option.value,
                                            )
                                        }
                                    >
                                        <span
                                            className="color-swatch"
                                            style={{
                                                backgroundColor: option.hex,
                                            }}
                                        />
                                        <span>{option.label}</span>
                                        {preferences.background ===
                                            option.value && <Check size={15} />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="accessibility-group">
                            <div className="group-title">
                                <Type size={18} /> Colore del testo
                            </div>
                            <div className="swatch-options text-swatch-options">
                                {textOptions.map((option) => (
                                    <button
                                        className="swatch-option"
                                        type="button"
                                        key={option.value}
                                        aria-label={`Testo ${option.label}`}
                                        aria-pressed={
                                            preferences.textColor ===
                                            option.value
                                        }
                                        onClick={() =>
                                            updatePreference(
                                                "textColor",
                                                option.value,
                                            )
                                        }
                                    >
                                        <span
                                            className="color-swatch"
                                            style={{
                                                backgroundColor: option.hex,
                                            }}
                                        />
                                        <span>{option.label}</span>
                                        {preferences.textColor ===
                                            option.value && <Check size={15} />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="accessibility-group speech-group">
                            <div className="group-title">
                                <Volume2 size={18} /> Lettore vocale
                            </div>
                            <p>
                                Ascolta i testi della pagina con una voce
                                italiana.
                            </p>
                            <div className="speech-controls">
                                <button
                                    type="button"
                                    className="speech-button speech-button-main"
                                    onClick={speakPage}
                                >
                                    <Play size={16} fill="currentColor" /> Avvia
                                </button>
                                <button
                                    type="button"
                                    className="speech-button"
                                    onClick={pauseSpeech}
                                    disabled={speechStatus === "idle"}
                                >
                                    {speechStatus === "paused" ? (
                                        <Play size={16} />
                                    ) : (
                                        <Pause size={16} />
                                    )}{" "}
                                    {speechStatus === "paused"
                                        ? "Riprendi"
                                        : "Pausa"}
                                </button>
                                <button
                                    type="button"
                                    className="speech-button"
                                    onClick={stopSpeech}
                                    disabled={speechStatus === "idle"}
                                >
                                    <Square size={14} fill="currentColor" />{" "}
                                    Stop
                                </button>
                            </div>
                        </div>

                        <button
                            className="reset-button"
                            type="button"
                            onClick={resetPreferences}
                        >
                            Ripristina preferenze
                        </button>
                    </div>
                </section>

                <section
                    className="games-section page-container"
                    id="giochi"
                    aria-labelledby="games-title"
                >
                    <div className="section-heading reveal">
                        <div>
                            <p className="section-kicker">
                                Scegli la tua missione
                            </p>
                            <h2 id="games-title">
                                Giochi per esploratori curiosi
                            </h2>
                        </div>
                        <p>
                            Ogni gioco allena una piccola abilità. Scegli quello
                            che ti va oggi.
                        </p>
                    </div>

                    <div className="games-grid">
                        {games.map((game, index) => {
                            const GameIcon = game.icon;
                            return (
                                <a
                                    className={`game-card reveal accent-${game.accent} ${!game.available ? "is-coming" : ""}`}
                                    href={game.href}
                                    key={game.number}
                                    style={
                                        {
                                            "--reveal-delay": `${index * 65}ms`,
                                        } as React.CSSProperties
                                    }
                                >
                                    <div className="game-card-top">
                                        <span className="game-number">
                                            {game.number}
                                        </span>
                                        <span className="game-icon">
                                            <GameIcon
                                                size={25}
                                                strokeWidth={2.2}
                                            />
                                        </span>
                                    </div>
                                    <div className="game-card-content">
                                        <h3>{game.title}</h3>
                                        <p>{game.description}</p>
                                    </div>
                                    <div className="game-card-footer">
                                        <span
                                            className={`game-status ${game.available ? "available" : ""}`}
                                        >
                                            {game.available && (
                                                <Play
                                                    size={13}
                                                    fill="currentColor"
                                                />
                                            )}{" "}
                                            {game.label}
                                        </span>
                                    </div>
                                </a>
                            );
                        })}
                    </div>
                </section>

                <section
                    className="how-section page-container reveal"
                    id="come-funziona"
                    aria-labelledby="how-title"
                >
                    <div className="how-illustration" aria-hidden="true">
                        <div className="map-orbit orbit-one" />
                        <div className="map-orbit orbit-two" />
                        <div className="map-center">
                            <Map size={38} />
                            <span>LM</span>
                        </div>
                        <span className="map-pin pin-one">
                            <BookOpen size={17} />
                        </span>
                        <span className="map-pin pin-two">
                            <StarIcon />
                        </span>
                        <span className="map-pin pin-three">
                            <Heart size={16} />
                        </span>
                    </div>
                    <div className="how-copy">
                        <p className="section-kicker">Il mondo di Lumylla</p>
                        <h2 id="how-title">Imparare è una scoperta</h2>
                        <p>
                            Lumylla è un arcipelago pieno di isole, correnti
                            gentili e parole nascoste. Lypo viaggia da un’isola
                            all’altra per raccogliere le lettere che il mare ha
                            portato via.
                        </p>
                        <div className="steps-list">
                            <div className="step-item">
                                <span>01</span>
                                <p>
                                    <strong>Scegli</strong> un gioco e prepara
                                    la tua missione.
                                </p>
                            </div>
                            <div className="step-item">
                                <span>02</span>
                                <p>
                                    <strong>Prova</strong> con calma: puoi
                                    rileggere tutto.
                                </p>
                            </div>
                            <div className="step-item">
                                <span>03</span>
                                <p>
                                    <strong>Scopri</strong> nuove parole e
                                    festeggia ogni passo.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <section
                    className="about-section page-container reveal"
                    aria-labelledby="about-title"
                >
                    <div className="about-card">
                        <div className="about-icon">
                            <CircleHelp size={25} />
                        </div>
                        <div>
                            <p className="section-kicker">Chi siamo</p>
                            <h2 id="about-title">
                                Un posto dove sentirsi capaci
                            </h2>
                            <p>
                                Siamo un gruppo di programmatori che ama
                                inventare giochi semplici, accoglienti e pieni
                                di fantasia. Questo spazio nasce per
                                accompagnare ogni ragazzo nella scoperta delle
                                parole, con strumenti che rispettano tempi e
                                modi diversi di imparare.
                                <br />
                                Se vuoi sapere chi siamo, ecco qui i nostri
                                contatti su Linkedin:
                            </p>
                            <a href="#chi-siamo" className="text-link">
                                Scopri di più <ArrowRight size={17} />
                            </a>
                        </div>
                    </div>
                </section>

                <section
                    className="coming-anchor page-container"
                    id="giochi-in-arrivo"
                    aria-label="Giochi in arrivo"
                >
                    <span>Altri giochi stanno arrivando a Lumylla.</span>
                </section>
            </main>

            <footer className="site-footer">
                <div className="page-container footer-inner">
                    <div className="footer-brand">
                        <BookOpen size={20} /> <strong>Parole in gioco</strong>
                    </div>
                    <p>Un’avventura educativa per leggere con calma.</p>
                    <span className="footer-note">
                        Fatto con cura per Lumylla{" "}
                        <Heart size={14} fill="currentColor" />
                    </span>
                </div>
            </footer>
        </div>
    );
}

function StarIcon() {
    return <Sparkles size={17} />;
}

export default App;
