export type SubjectLocale = 'en' | 'es';

interface SubjectEntry {
    labels: Record<SubjectLocale, string>;
    aliases?: string[];
    broad?: boolean;
}

export const MAX_IMPORTED_SUBJECTS = 6;

const SUBJECT_TAXONOMY: SubjectEntry[] = [
    // Broad fallback categories are only used when no specific subject matches
    {
        labels: { es: 'Ficción', en: 'Fiction' },
        broad: true,
        aliases: ['fiction, general', 'general fiction', 'narrativa ficcion', 'narrativa']
    },
    {
        labels: { es: 'No ficción', en: 'Non-fiction' },
        broad: true,
        aliases: ['nonfiction', 'non fiction', 'adult nonfiction']
    },
    {
        labels: { es: 'Literatura', en: 'Literature' },
        broad: true,
        aliases: ['literature and fiction']
    },
    {
        labels: { es: 'Novelas', en: 'Novels' },
        broad: true,
        aliases: ['novel', 'novela']
    },
    {
        labels: { es: 'Infantil y juvenil', en: 'Children and young adult' },
        broad: true,
        aliases: ['juvenile', 'juvenile literature']
    },

    // Core fiction and narrative genres
    {
        labels: { es: 'Fantasía', en: 'Fantasy' },
        aliases: [
            'fantasy fiction',
            'fantasy stories',
            'english fantasy fiction',
            'childrens fantasy fiction',
            'fantastic fiction',
            'novela fantastica',
            'novela fantastica inglesa',
            'ficcion fantastica',
            'ficcion fantastica inglesa',
            'literatura fantastica',
            'narrativa fantastica',
            'roman fantastique',
            'literature and fiction, fantasy',
            'fiction, fantasy, general',
            'fiction, fantasy'
        ]
    },
    {
        labels: { es: 'Fantasía épica', en: 'Epic fantasy' },
        aliases: ['high fantasy', 'alta fantasia', 'epic', 'epic fiction', 'fantasy - epic']
    },
    {
        labels: { es: 'Fantasía urbana', en: 'Urban fantasy' }
    },
    {
        labels: { es: 'Fantasía romántica', en: 'Romantasy' },
        aliases: ['romantic fantasy']
    },
    {
        labels: { es: 'Ciencia ficción', en: 'Science fiction' },
        aliases: [
            'sci-fi',
            'scifi',
            'fiction, science fiction, general',
            'fiction, science fiction',
            'science fiction, general',
            'novela de ciencia ficcion',
            'roman de science-fiction'
        ]
    },
    { labels: { es: 'Space opera', en: 'Space opera' } },
    { labels: { es: 'Cyberpunk', en: 'Cyberpunk' } },
    { labels: { es: 'Steampunk', en: 'Steampunk' } },
    {
        labels: { es: 'Ficción histórica', en: 'Historical fiction' },
        aliases: ['novela historica', 'narrativa historica', 'historical novel', 'roman historique']
    },
    {
        labels: { es: 'Ficción literaria', en: 'Literary fiction' },
        aliases: ['literary']
    },
    {
        labels: { es: 'Ficción psicológica', en: 'Psychological fiction' },
        aliases: ['fiction, psychological', 'psychological', 'novela psicologica']
    },
    {
        labels: { es: 'Ficción filosófica', en: 'Philosophical fiction' },
        aliases: ['philosophical novels', 'novela filosofica']
    },
    { labels: { es: 'Ficción especulativa', en: 'Speculative fiction' } },
    {
        labels: { es: 'Ficción cristiana', en: 'Christian fiction' },
        aliases: ['english christian fiction', 'novela cristiana']
    },
    {
        labels: { es: 'Novela de aprendizaje', en: 'Coming-of-age' },
        aliases: ['bildungsromans', 'bildungsroman', 'coming of age', 'novela de formacion']
    },
    {
        labels: { es: 'Ficción infantil', en: "Children's fiction" },
        aliases: [
            'childrens books',
            'childrens stories',
            'childrens stories, english',
            'childrens stories, german',
            'english childrens stories',
            'childrens',
            'children',
            'infantil',
            'cuentos infantiles',
            'cuentos ingleses',
            'literatura infantil',
            'jeugdboeken'
        ]
    },
    {
        labels: { es: 'Ficción juvenil', en: 'Young adult fiction' },
        aliases: [
            'juvenile fiction',
            'child and youth fiction',
            'young adult',
            'novela juvenil',
            'literatura juvenil',
            'narrativa juvenil',
            'literature and fiction, juvenile',
            'ya fiction',
            'teen fiction',
            'middle grade',
            'roman pour la jeunesse',
            'romans, nouvelles, etc. pour la jeunesse'
        ]
    },
    {
        labels: { es: 'No ficción juvenil', en: 'Young adult nonfiction' },
        aliases: ['juvenile nonfiction', 'juvenile works', 'young adult non-fiction', 'no ficcion infantil y juvenil']
    },
    {
        labels: { es: 'Novela negra', en: 'Noir' },
        aliases: ['hardboiled', 'noir fiction', 'roman noir']
    },
    {
        labels: { es: 'Novela policiaca', en: 'Crime fiction' },
        aliases: [
            'crime',
            'crimen',
            'detective',
            'detectives',
            'detective and mystery stories',
            'mystery and detective stories',
            'police procedural',
            'novela de misterio',
            'roman policier'
        ]
    },
    {
        labels: { es: 'Crímenes reales', en: 'True crime' },
        aliases: ['crimen real']
    },
    {
        labels: { es: 'Misterio', en: 'Mystery' },
        aliases: ['cozy mystery', 'misterios', 'mysteries']
    },
    {
        labels: { es: 'Suspense', en: 'Thriller' },
        aliases: [
            'thrillers',
            'suspense fiction',
            'fiction, suspense',
            'fiction, thrillers, suspense',
            'fiction, thrillers, general',
            'intriga',
            'novela de suspense'
        ]
    },
    {
        labels: { es: 'Thriller psicológico', en: 'Psychological thriller' },
        aliases: ['suspense psicologico']
    },
    {
        labels: { es: 'Thriller histórico', en: 'Historical thriller' },
        aliases: ['suspense historico']
    },
    {
        labels: { es: 'Terror', en: 'Horror' },
        aliases: [
            'horror tales',
            'horror fiction',
            'horreur',
            'novela terror',
            'novelas de terror',
            'novela de terror',
            'literatura de terror',
            'cuentos de terror',
            'miedo'
        ]
    },
    {
        labels: { es: 'Romance', en: 'Romance' },
        aliases: ['romantica', 'novela romantica', 'love stories', 'contemporary romance', 'romance fiction']
    },
    { labels: { es: 'Romance histórico', en: 'Historical romance' } },
    {
        labels: { es: 'Aventura', en: 'Adventure' },
        aliases: [
            'adventure stories',
            'adventure fiction',
            'adventure and adventurers',
            'adventure and adventurers, fiction',
            'action and adventure',
            'action and adventure fiction',
            'fiction, action and adventure',
            'imaginary voyages',
            'relatos de aventuras',
            'relatos de aventura',
            'aventuras',
            'aventures',
            'novela de aventuras'
        ]
    },
    {
        labels: { es: 'Acción', en: 'Action' },
        aliases: ['action fiction']
    },
    {
        labels: { es: 'Distopía', en: 'Dystopia' },
        aliases: ['dystopian', 'dystopian fiction']
    },
    {
        labels: { es: 'Realismo mágico', en: 'Magical realism' },
        aliases: ['magic realism']
    },
    {
        labels: { es: 'Gótico', en: 'Gothic' },
        aliases: ['gothic fiction', 'novela gotica']
    },
    {
        labels: { es: 'Humor', en: 'Humor' },
        aliases: ['humour', 'comedy', 'comedia', 'humor grafico']
    },
    { labels: { es: 'Sátira', en: 'Satire' } },
    {
        labels: { es: 'Cuentos', en: 'Short stories' },
        aliases: ['relatos', 'relatos cortos', 'short story', 'nouvelles']
    },
    {
        labels: { es: 'Cuentos de hadas', en: 'Fairy tales' },
        aliases: ['fairy tale', 'contes de fees', 'sprookjes']
    },
    {
        labels: { es: 'Poesía', en: 'Poetry' },
        aliases: ['poems', 'poesias', 'poesia espanola', 'epic poems', 'epic poetry', 'poesia epica', 'litterature epique']
    },
    {
        labels: { es: 'Teatro', en: 'Drama' },
        aliases: ['play', 'plays', 'obra de teatro', 'artes dramaticas', 'teatro espanol']
    },
    {
        labels: { es: 'Ensayo', en: 'Essays' },
        aliases: ['essay', 'ensayos', 'ensayo politico', 'ensayo historico']
    },
    {
        labels: { es: 'Antología', en: 'Anthology' },
        aliases: ['antologias', 'collections']
    },
    {
        labels: { es: 'Crítica literaria', en: 'Literary criticism' }
    },
    {
        labels: { es: 'Literatura clásica', en: 'Classic literature' },
        aliases: ['classic fiction', 'classics', 'clasicos']
    },
    {
        labels: { es: 'Literatura española', en: 'Spanish literature' },
        aliases: ['spanish fiction', 'narrativa espanola', 'novela espanola']
    },
    {
        labels: { es: 'Literatura gallega', en: 'Galician literature' },
        aliases: ['literatura galega', 'narrativa galega']
    },
    {
        labels: { es: 'Literatura inglesa', en: 'English literature' },
        aliases: ['english fiction', 'british and irish fiction']
    },
    {
        labels: { es: 'Literatura francesa', en: 'French literature' },
        aliases: ['french fiction', 'novelas francesas', 'novela francesa']
    },
    {
        labels: { es: 'Literatura alemana', en: 'German literature' },
        aliases: ['german fiction', 'novela alemana']
    },
    {
        labels: { es: 'Literatura italiana', en: 'Italian literature' },
        aliases: ['italian fiction', 'novela italiana']
    },
    {
        labels: { es: 'Literatura rusa', en: 'Russian literature' },
        aliases: ['russian fiction', 'novela rusa']
    },
    {
        labels: { es: 'Literatura japonesa', en: 'Japanese literature' },
        aliases: ['japanese fiction', 'novela japonesa']
    },
    {
        labels: { es: 'Literatura estadounidense', en: 'American literature' },
        aliases: ['american fiction', 'novela estadounidense', 'romance norte americano']
    },
    {
        labels: { es: 'Literatura latinoamericana', en: 'Latin American literature' },
        aliases: ['latin american fiction', 'literatura hispanoamericana', 'narrativa hispanoamericana']
    },
    {
        labels: { es: 'Literatura argentina', en: 'Argentine literature' },
        aliases: ['argentine fiction', 'novela argentina']
    },
    {
        labels: { es: 'Literatura colombiana', en: 'Colombian literature' },
        aliases: ['colombian fiction', 'roman colombien', 'novela colombiana']
    },
    {
        labels: { es: 'Literatura mexicana', en: 'Mexican literature' },
        aliases: ['mexican fiction', 'novela mexicana']
    },
    { labels: { es: 'Literatura universal', en: 'World literature' } },
    {
        labels: { es: 'Cómics y novela gráfica', en: 'Comics and graphic novels' },
        aliases: [
            'comics',
            'comic',
            'graphic novels',
            'graphic novel',
            'graphic novels comics',
            'comic books, strips, etc',
            'comic books, strips',
            'cartoons and comics',
            'comics and graphic novels, literary',
            'bandes dessinees',
            'bandes dessinees fantastiques',
            'romans graphiques',
            'novela grafica',
            'sequential art',
            'tebeos',
            'historieta',
            'historietas'
        ]
    },
    {
        labels: { es: 'Manga', en: 'Manga' },
        aliases: ['shonen', 'shojo', 'seinen', 'josei']
    },

    // Biography, history, and mythology
    {
        labels: { es: 'Biografía', en: 'Biography' },
        aliases: ['biografias', 'biographies', 'biography and autobiography']
    },
    { labels: { es: 'Autobiografía', en: 'Autobiography' } },
    {
        labels: { es: 'Memorias', en: 'Memoir' },
        aliases: ['memoirs']
    },
    {
        labels: { es: 'Historia', en: 'History' },
        aliases: ['history, general', 'histoire']
    },
    { labels: { es: 'Historia universal', en: 'World history' } },
    {
        labels: { es: 'Prehistoria', en: 'Prehistory' },
        aliases: ['prehistoric']
    },
    {
        labels: { es: 'Historia antigua', en: 'Ancient history' },
        aliases: ['historia - antiguedad', 'antiguedad', 'antiguas civilizaciones', 'ancient civilizations']
    },
    {
        labels: { es: 'Historia medieval', en: 'Medieval history' },
        aliases: ['historia - medieval', 'edad media', 'middle ages']
    },
    { labels: { es: 'Historia moderna', en: 'Modern history' } },
    { labels: { es: 'Historia contemporánea', en: 'Contemporary history' } },
    {
        labels: { es: 'Historia de España', en: 'Spanish history' },
        aliases: ['historia - espana']
    },
    {
        labels: { es: 'Historia de Galicia', en: 'Galician history' },
        aliases: ['historia de galiza']
    },
    { labels: { es: 'Historia de Europa', en: 'European history' } },
    {
        labels: { es: 'Historia de América', en: 'History of the Americas' },
        aliases: ['american history', 'latin american history']
    },
    {
        labels: { es: 'Historia de Asia', en: 'Asian history' },
        aliases: ['chinese history', 'historia de china']
    },
    {
        labels: { es: 'Historia militar', en: 'Military history' },
        aliases: ['military', 'militar']
    },
    {
        labels: { es: 'Segunda Guerra Mundial', en: 'World War II' },
        aliases: ['historia - ii guerra mundial', 'ww2', 'ii guerra mundial', 'world war, 1939-1945']
    },
    {
        labels: { es: 'Primera Guerra Mundial', en: 'World War I' },
        aliases: ['ww1', 'i guerra mundial', 'world war, 1914-1918']
    },
    {
        labels: { es: 'Guerra Civil española', en: 'Spanish Civil War' },
        aliases: ['guerra civil', 'guerra civil e posguerra']
    },
    {
        labels: { es: 'Guerra', en: 'War' },
        aliases: ['warfare']
    },
    {
        labels: { es: 'Espionaje', en: 'Espionage' },
        aliases: ['spy', 'spy stories', 'espionage fiction']
    },
    {
        labels: { es: 'Arqueología', en: 'Archaeology' },
        aliases: ['archeology', 'arqueoloxia']
    },
    {
        labels: { es: 'Egiptología', en: 'Egyptology' },
        aliases: ['ancient egypt', 'antiguo egipto']
    },
    {
        labels: { es: 'Mitología', en: 'Mythology' },
        aliases: ['mitologia - religion', 'mythology and folklore', 'gods and goddesses', 'legends']
    },
    {
        labels: { es: 'Mitología griega', en: 'Greek mythology' },
        aliases: ['mythology, greek', 'greek gods', 'dieux grecs']
    },
    {
        labels: { es: 'Mitología nórdica', en: 'Norse mythology' },
        aliases: ['mythology, norse']
    },
    {
        labels: { es: 'Mitología celta', en: 'Celtic mythology' },
        aliases: ['mythology, celtic']
    },
    {
        labels: { es: 'Mitología egipcia', en: 'Egyptian mythology' },
        aliases: ['mythology, egyptian']
    },
    {
        labels: { es: 'Fábulas y leyendas', en: 'Legends and fables' },
        aliases: ['legends, myths, fables', 'leyendas', 'fabulas', 'fables']
    },
    {
        labels: { es: 'Folclore', en: 'Folklore' },
        aliases: ['urban folklore', 'leyendas urbanas', 'urban legends']
    },

    // Humanities, social sciences, and business
    {
        labels: { es: 'Filosofía', en: 'Philosophy' },
        aliases: ['political philosophy', 'french philosophy']
    },
    { labels: { es: 'Ética', en: 'Ethics' } },
    { labels: { es: 'Psicología', en: 'Psychology' } },
    {
        labels: { es: 'Sociología', en: 'Sociology' },
        aliases: ['social science', 'social sciences', 'ciencias sociales']
    },
    {
        labels: { es: 'Antropología', en: 'Anthropology' },
        aliases: [
            'antropologia fisica',
            'antropologia cultural',
            'physical anthropology',
            'cultural anthropology',
            'etnografia',
            'ethnography'
        ]
    },
    {
        labels: { es: 'Política', en: 'Politics' },
        aliases: ['political science', 'world politics', 'ciencia politica']
    },
    {
        labels: { es: 'Geopolítica', en: 'Geopolitics' },
        aliases: ['international relations', 'relaciones internacionales', 'diplomacy']
    },
    { labels: { es: 'Geografía', en: 'Geography' } },
    { labels: { es: 'Geografía política', en: 'Political geography' } },
    {
        labels: { es: 'Derecho', en: 'Law' },
        aliases: ['criminology', 'criminologia']
    },
    { labels: { es: 'Economía', en: 'Economics' } },
    {
        labels: { es: 'Finanzas', en: 'Finance' },
        aliases: ['personal finance', 'finanzas personales']
    },
    {
        labels: { es: 'Negocios', en: 'Business' },
        aliases: ['entrepreneurship', 'emprendimiento', 'business and economics']
    },
    { labels: { es: 'Marketing', en: 'Marketing' } },
    { labels: { es: 'Gestión', en: 'Management' } },
    {
        labels: { es: 'Periodismo', en: 'Journalism' },
        aliases: ['cronica', 'cronicas']
    },
    {
        labels: { es: 'Educación', en: 'Education' },
        aliases: ['pedagogy', 'pedagogia']
    },
    {
        labels: { es: 'Referencia', en: 'Reference' },
        aliases: ['diccionario', 'diccionarios', 'dictionaries', 'encyclopedias', 'enciclopedias', 'enciclopedia']
    },
    {
        labels: { es: 'Lingüística', en: 'Linguistics' },
        aliases: ['language arts and disciplines', 'lengua y literatura', 'foreign language study', 'filologia', 'philology']
    },

    // Science, technology, and health
    {
        labels: { es: 'Ciencia', en: 'Science' },
        aliases: ['divulgacion cientifica', 'ciencia y tecnologia', 'natural science', 'historia de la ciencia', 'history of science']
    },
    {
        labels: { es: 'Física', en: 'Physics' },
        aliases: ['fisica nuclear', 'quantum physics', 'fisica cuantica']
    },
    {
        labels: { es: 'Astronomía', en: 'Astronomy' },
        aliases: ['astronomia - astronautica', 'astronautics', 'astronautica', 'cosmology', 'cosmologia']
    },
    { labels: { es: 'Astrofísica', en: 'Astrophysics' } },
    { labels: { es: 'Química', en: 'Chemistry' } },
    { labels: { es: 'Biología', en: 'Biology' } },
    {
        labels: { es: 'Evolución', en: 'Evolution' },
        aliases: ['evolucion humana', 'human evolution']
    },
    { labels: { es: 'Genética', en: 'Genetics' } },
    {
        labels: { es: 'Paleontología', en: 'Paleontology' },
        aliases: ['dinosaurs', 'dinosaurios']
    },
    {
        labels: { es: 'Meteorología', en: 'Meteorology' },
        aliases: ['climatology', 'climatologia']
    },
    { labels: { es: 'Botánica', en: 'Botany' } },
    { labels: { es: 'Zoología', en: 'Zoology' } },
    {
        labels: { es: 'Geología', en: 'Geology' },
        aliases: ['earth sciences', 'ciencias de la tierra']
    },
    {
        labels: { es: 'Matemáticas', en: 'Mathematics' },
        aliases: ['math', 'maths', 'statistics', 'estadistica']
    },
    {
        labels: { es: 'Medicina', en: 'Medicine' },
        aliases: ['anatomy', 'anatomia', 'pharmacology', 'farmacologia']
    },
    {
        labels: { es: 'Neurociencia', en: 'Neuroscience' },
        aliases: ['neurosciences']
    },
    {
        labels: { es: 'Salud y bienestar', en: 'Health and wellness' },
        aliases: ['health', 'health and fitness', 'fitness', 'nutrition', 'nutricion', 'salud']
    },
    {
        labels: { es: 'Ingeniería', en: 'Engineering' },
        aliases: ['construccion', 'construction']
    },
    {
        labels: { es: 'Informática', en: 'Computer science' },
        aliases: ['computers', 'computing', 'ciencias de la computacion', 'information technology']
    },
    {
        labels: { es: 'Programación', en: 'Programming' },
        aliases: ['coding', 'web development', 'computer programming']
    },
    {
        labels: { es: 'Ingeniería de software', en: 'Software engineering' },
        aliases: ['software development']
    },
    {
        labels: { es: 'Inteligencia artificial', en: 'Artificial intelligence' },
        aliases: ['machine learning', 'aprendizaje automatico', 'deep learning']
    },
    {
        labels: { es: 'Ciberseguridad', en: 'Cybersecurity' },
        aliases: ['computer security', 'seguridad informatica']
    },
    {
        labels: { es: 'Tecnología', en: 'Technology' },
        aliases: ['technology and engineering']
    },

    // Arts, culture, and religion
    {
        labels: { es: 'Arte', en: 'Art' },
        aliases: ['arts', 'art history', 'historia del arte', 'painting', 'pintura', 'sculpture', 'escultura']
    },
    {
        labels: { es: 'Arquitectura', en: 'Architecture' },
        aliases: ['urbanismo', 'urban planning']
    },
    { labels: { es: 'Fotografía', en: 'Photography' } },
    {
        labels: { es: 'Música', en: 'Music' },
        aliases: ['historia de la musica', 'music history']
    },
    {
        labels: { es: 'Cine', en: 'Cinema' },
        aliases: ['film', 'movies', 'motion pictures']
    },
    {
        labels: { es: 'Artes escénicas', en: 'Performing arts' },
        aliases: ['dance', 'danza']
    },
    {
        labels: { es: 'Diseño', en: 'Design' },
        aliases: ['graphic design', 'diseno grafico']
    },
    {
        labels: { es: 'Religión', en: 'Religion' },
        aliases: ['religion y espiritualidad', 'theology', 'teologia', 'historia de iglesia']
    },
    {
        labels: { es: 'Cristianismo', en: 'Christianity' },
        aliases: ['christian', 'religion - cristianismo', 'biblia', 'bible']
    },
    {
        labels: { es: 'Islam', en: 'Islam' },
        aliases: ['islamic', 'religion - islamismo']
    },
    {
        labels: { es: 'Judaísmo', en: 'Judaism' },
        aliases: ['jewish']
    },
    {
        labels: { es: 'Budismo', en: 'Buddhism' },
        aliases: ['buddhist', 'religion - budismo']
    },
    {
        labels: { es: 'Espiritualidad', en: 'Spirituality' },
        aliases: ['spiritual', 'body, mind and spirit', 'cuerpo, mente y espiritu', 'new age']
    },
    {
        labels: { es: 'Esoterismo', en: 'Esotericism' },
        aliases: ['alquimia', 'alchemy']
    },
    {
        labels: { es: 'Ocultismo', en: 'Occultism' },
        aliases: ['occult', 'adivinacion', 'divination', 'brujeria', 'witchcraft']
    },
    { labels: { es: 'Astrología', en: 'Astrology' } },
    { labels: { es: 'Parapsicología', en: 'Parapsychology' } },
    {
        labels: { es: 'Fenómenos paranormales', en: 'Paranormal phenomena' },
        aliases: [
            'paranormal',
            'supernatural',
            'surnaturel',
            'unexplained phenomena',
            'sobrenatural',
            'espiritismo',
            'misterios de la historia',
            'misterios de la antiguedad'
        ]
    },
    {
        labels: { es: 'Ovnis', en: 'UFOs' },
        aliases: ['ufology', 'ufologia', 'ufologia - extraterrestres', 'unidentified flying objects']
    },
    {
        labels: { es: 'Sociedades secretas', en: 'Secret societies' },
        aliases: ['conspiraciones', 'conspiracy theories', 'templars', 'templarios']
    },

    // Lifestyle and recurring motifs
    {
        labels: { es: 'Viajes', en: 'Travel' },
        aliases: ['voyages and travels', 'turismo guias', 'paises y viajes', 'travel guides', 'guias de viaje']
    },
    { labels: { es: 'Naturaleza', en: 'Nature' } },
    {
        labels: { es: 'Medio ambiente', en: 'Environment' },
        aliases: ['ecology', 'ecologia', 'ecologia y medio ambiente', 'climate change', 'cambio climatico']
    },
    {
        labels: { es: 'Jardinería', en: 'Gardening' },
        aliases: ['jardineria y paisajismo', 'landscaping']
    },
    {
        labels: { es: 'Animales', en: 'Animals' },
        aliases: ['pets', 'mascotas']
    },
    {
        labels: { es: 'Gastronomía', en: 'Gastronomy' },
        aliases: ['cooking', 'cocina', 'food', 'recipes', 'recetas']
    },
    {
        labels: { es: 'Deportes', en: 'Sports' },
        aliases: ['sports and recreation']
    },
    { labels: { es: 'Ajedrez', en: 'Chess' } },
    {
        labels: { es: 'Juegos', en: 'Games' },
        aliases: ['board games', 'juegos de mesa', 'role-playing games', 'juegos de rol']
    },
    {
        labels: { es: 'Videojuegos', en: 'Video games' },
        aliases: ['gaming']
    },
    {
        labels: { es: 'Autoayuda', en: 'Self-help' },
        aliases: ['self help', 'autoayuda y superacion', 'desarrollo personal', 'personal growth']
    },
    {
        labels: { es: 'Familia', en: 'Family' },
        aliases: ['parenting', 'relationships', 'crianza', 'family and relationships', 'familie']
    },
    {
        labels: { es: 'Wéstern', en: 'Western' },
        aliases: ['westerns', 'western stories']
    },
    {
        labels: { es: 'Supervivencia', en: 'Survival' },
        aliases: ['survival stories', 'survival skills']
    },
    {
        labels: { es: 'Postapocalíptico', en: 'Post-apocalyptic' },
        aliases: ['apocalyptic']
    },
    { labels: { es: 'Vampiros', en: 'Vampires' } },
    { labels: { es: 'Zombis', en: 'Zombies' } },
    {
        labels: { es: 'Brujas', en: 'Witches' },
        aliases: ['witch']
    },
    {
        labels: { es: 'Fantasmas', en: 'Ghosts' },
        aliases: ['ghost stories', 'haunted houses', 'haunted house', 'maisons hantees']
    },
    {
        labels: { es: 'Magia', en: 'Magic' },
        aliases: ['magie', 'magicians', 'wizards']
    },
    { labels: { es: 'Viajes en el tiempo', en: 'Time travel' } },
    { labels: { es: 'Historia alternativa', en: 'Alternate history' } },
    {
        labels: { es: 'Alienígenas', en: 'Aliens' },
        aliases: ['extraterrestrial beings', 'extraterrestres']
    },
    {
        labels: { es: 'Robots', en: 'Robots' },
        aliases: ['robot']
    }
];

const NOISY_PREFIX_PATTERN =
    /^(?:genre|intended\s+public|audience|nyt|award|reading\s+level|collection(?:id)?|language|oclc|lcc|ddc|serie|series|place|person|time|subject)\s*[:=-]/i;
const MACHINE_TAG_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)+$/i;
const READING_GRADE_PATTERN = /\b(?:grades?\s*\d|\d+(?:st|nd|rd|th)\s+grade|accelerated\s+reader|reading\s+list)\b/i;
const LCC_CODE_PATTERN = /^[A-Z]{1,3}\d{2,5}(?:\.[A-Z0-9]+)*$/i;
const DEWEY_CODE_PATTERN = /^\d{3}(?:[./]\d+)+$/;
const BISAC_CODE_PATTERN = /^[A-Z]{3}\d{6}$/;
const VOLUME_MARKER_PATTERN = /^vol\.?\s*\d+$/i;

const MARC_NOISE_PATTERNS = [
    /\b\d{4}\s*-\s*(?:\d{4})?\b/,
    /\((?:fictitious|fictional|imaginary)\s+(?:character|place)\)/i,
    /\(lieu\s+imaginaire\)/i,
    /\((?:personaje\s+ficticio|lugar\s+imaginario)\)/i,
    /\bfictional\s+works\b/i,
    /\[publication\s+type]/i,
    /\bpublication\s+type\b/i,
    /\bnobel\s+prize\b/i,
    /\bin\s+(?:fiction|literature)$/i,
    /\b(?:greek|roman|norse)\s+deity\b/i,
    /^translations?\s+(?:from|into|in)\b/i,
    /^traducciones?\s+(?:del|al|en)\b/i,
    /^critique\s+et\b/i,
    /\blanguage\s+materials?$/i,
    /\blanguage$/i,
    /history\s+and\s+criticism$/i,
    /historia\s+y\s+cr[ií]tica$/i,
    /study\s+and\s+teaching$/i,
    /cliffs\s*notes/i
];

function normalizeKey(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/['’`]/g, '')
        .replace(/&/g, ' and ')
        .replace(/\s+/g, ' ')
        .trim();
}

function buildLookup(taxonomy: SubjectEntry[]): Map<string, SubjectEntry> {
    const map = new Map<string, SubjectEntry>();
    for (const entry of taxonomy) {
        for (const label of Object.values(entry.labels)) {
            map.set(normalizeKey(label), entry);
        }
        if (entry.aliases) {
            for (const alias of entry.aliases) {
                map.set(normalizeKey(alias), entry);
            }
        }
    }
    return map;
}

const SUBJECT_LOOKUP = buildLookup(SUBJECT_TAXONOMY);

function normalizeSegment(segment: string): string {
    return segment
        .replace(/^(?:spanish|español|french|english|german|portuguese|dutch)\s*:\s*/i, '')
        .replace(/\s*,\s*(?:fiction|juvenile fiction|stories|general|english|spanish|french|german)$/i, '')
        .replace(/\s*\((?:novelas|libros|novel|fiction)\)\s*$/i, '')
        .replace(/^[\s.,;:*_~!?¡¿"'-]+|[\s.,;:*_~!?¡¿"'-]+$/g, '')
        .trim();
}

function isCatalogArtifact(segment: string): boolean {
    const trimmed = segment.trim();
    if (!trimmed) return true;
    return (
        NOISY_PREFIX_PATTERN.test(trimmed) ||
        MACHINE_TAG_PATTERN.test(trimmed) ||
        READING_GRADE_PATTERN.test(trimmed) ||
        LCC_CODE_PATTERN.test(trimmed) ||
        DEWEY_CODE_PATTERN.test(trimmed) ||
        BISAC_CODE_PATTERN.test(trimmed) ||
        VOLUME_MARKER_PATTERN.test(trimmed) ||
        MARC_NOISE_PATTERNS.some((pattern) => pattern.test(trimmed))
    );
}

function resolveCandidate(raw: string): SubjectEntry | undefined {
    const cleaned = normalizeSegment(raw);
    if (!cleaned) return undefined;
    return SUBJECT_LOOKUP.get(normalizeKey(cleaned));
}

export function normalizeSubjects(
    rawSubjects: string[],
    targetLocale: SubjectLocale,
    maxCount: number = MAX_IMPORTED_SUBJECTS
): string[] {
    const specificCounts = new Map<string, number>();
    const broadCounts = new Map<string, number>();

    const recordVote = (entry: SubjectEntry) => {
        const target = entry.broad ? broadCounts : specificCounts;
        const label = entry.labels[targetLocale];
        target.set(label, (target.get(label) ?? 0) + 1);
    };

    for (const rawSubject of rawSubjects) {
        const matchedInRaw = new Set<SubjectEntry>();
        const directFullMatch = resolveCandidate(rawSubject);

        if (directFullMatch) {
            matchedInRaw.add(directFullMatch);
        } else if (!isCatalogArtifact(rawSubject)) {
            const segments = rawSubject
                .split(/\s*(?:\/|--|;|\s-\s)\s*/)
                .map((part) => part.trim())
                .filter(Boolean);

            for (const segment of segments) {
                if (isCatalogArtifact(segment)) continue;
                const cleanedSegment = normalizeSegment(segment);
                if (!cleanedSegment) continue;

                const directSegMatch = SUBJECT_LOOKUP.get(normalizeKey(cleanedSegment));
                if (directSegMatch) {
                    matchedInRaw.add(directSegMatch);
                } else if (cleanedSegment.includes(',') || cleanedSegment.includes('&')) {
                    const subParts = cleanedSegment
                        .split(/\s*[,&]\s*/)
                        .map((part) => part.trim())
                        .filter(Boolean);

                    for (const sub of subParts) {
                        const subMatch = resolveCandidate(sub);
                        if (subMatch) {
                            matchedInRaw.add(subMatch);
                        }
                    }
                }
            }
        }

        for (const entry of matchedInRaw) {
            recordVote(entry);
        }
    }

    const sourceMap = specificCounts.size > 0 ? specificCounts : broadCounts;
    return Array.from(sourceMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, maxCount)
        .map(([label]) => label);
}
