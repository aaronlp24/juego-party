// =============================================================
//  ANIMES DE «ADIVINA EL OPENING»
//
//  Cada línea: [ nombre que se ve, dirección en AnimeThemes, saga (opcional), openings (opcional) ]
//
//  ¿QUIERES AÑADIR UNO?
//    1. Búscalo en https://animethemes.moe y entra en su página.
//    2. Copia el final de la dirección:
//         https://animethemes.moe/anime/death_note  →  'death_note'
//    3. Añade una línea en el grupo que más le pegue, con su nombre corto (sale en los botones del móvil).
//
//  GRUPOS: las respuestas falsas salen del mismo grupo que la buena, para que no
//  canten. Cada grupo necesita al menos 4 animes de sagas distintas.
//
//  Si una palabra es muy larga para el botón, \u00AD dice por dónde partirla.
//
//  SAGA: los de la misma saga nunca salen juntos (sería imposible acertar).
//  OPENINGS: si tiene muchos, cuáles pueden sonar, p. ej. [1, 2, 3]. Sin nada, todos.
// =============================================================

const GRUPOS = {
  // De toda la vida (los 70, 80, 90 y principios de los 2000)
  clasicos: [
    ['Dragon Ball', 'dragon_ball', 'dragon ball'],
    ['Dragon Ball Z', 'dragon_ball_z', 'dragon ball'],
    ['Oliver y Benji', 'captain_tsubasa'],
    ['Caballeros del Zodiaco', 'saint_seiya'],
    ['Sailor Moon', 'bishoujo_senshi_sailor_moon'],
    ['Sakura, cazadora de cartas', 'cardcaptor_sakura'],
    ['Ranma ½', 'ranma', 'takahashi', [1, 2]],
    ['Inuyasha', 'inuyasha', 'takahashi'],
    ['Yu Yu Hakusho', 'yuuyuuhakusho'],
    ['Yu-Gi-Oh!', 'yugioh_duel_monsters'],
    ['Pokémon', 'pokemon'],
    ['Digimon', 'digimon_adventure'],
    ['Evangelion', 'neon_genesis_evangelion'],
    ['Cowboy Bebop', 'cowboy_bebop'],
    ['Detective Conan', 'detective_conan', '', [1, 2, 3, 4]],
    ['Lupin III', 'lupin_iii'],
    ['Shaman King', 'shaman_king'],
    ['Kenshin', 'rurouni_kenshin_meiji_kenkaku_romantan'],
    ['Initial D', 'initial_d_first_stage'],
    ['Mazinger Z', 'mazinger_z'],
    ['Shin Chan', 'crayon_shin_chan', '', [1, 2, 3]],
  ],

  // Acción de los 2000
  accion2000: [
    ['Naruto', 'naruto', 'naruto'],
    ['Naruto Shippuden', 'naruto_shippuuden', 'naruto', [1, 2, 3, 5, 6, 9, 16]],
    ['One Piece', 'one_piece', '', [1, 2, 3, 4, 9, 13, 15, 20, 26]],
    ['Bleach', 'bleach', '', [1, 2, 3, 5, 6, 9, 13]],
    ['Fullmetal Alchemist', 'fullmetal_alchemist', 'fma'],
    ['Fullmetal Brother\u00ADhood', 'fullmetal_alchemist_brotherhood', 'fma'],
    ['Soul Eater', 'soul_eater'],
    ['Fairy Tail', 'fairy_tail', '', [1, 3, 6, 11, 14]],
    ['Gintama', 'gintama'],
    ['Reborn!', 'katekyo_hitman_reborn'],
    ['Samurai Champloo', 'samurai_champloo'],
    ['Gurren Lagann', 'tengen_toppa_gurren_lagann'],
    ['Code Geass', 'code_geass_hangyaku_no_lelouch'],
  ],

  // Acción de 2010 en adelante
  accionNueva: [
    ['Dragon Ball Super', 'dragon_ball_super', 'dragon ball'],
    ['Ataque a los Titanes', 'shingeki_no_kyojin'],
    ['Kimetsu no Yaiba', 'kimetsu_no_yaiba'],
    ['My Hero Academia', 'boku_no_hero_academia'],
    ['Hunter × Hunter', 'hunter_x_hunter_2011'],
    ['One Punch Man', 'one_punch_man'],
    ['Tokyo Ghoul', 'tokyo_ghoul'],
    ['Jujutsu Kaisen', 'jujutsu_kaisen'],
    ['Chainsaw Man', 'chainsaw_man'],
    ['Black Clover', 'black_clover_tv', '', [1, 3, 10]],
    ['Blue Exorcist', 'ao_no_exorcist'],
    ['Noragami', 'noragami'],
    ['Mob Psycho 100', 'mob_psycho_100'],
    ['Dr. Stone', 'dr_stone'],
    ['JoJo’s', 'jojo_no_kimyou_na_bouken'],
    ['Nanatsu no Taizai', 'nanatsu_no_taizai'],
    ['Vinland Saga', 'vinland_saga'],
    ['Cyberpunk: Edge\u00ADrunners', 'cyberpunk_edgerunners'],
    ['Dandadan', 'dandadan'],
    ['Kaiju No. 8', 'kaijuu_8_gou'],
    ['Solo Leveling', 'ore_dake_level_up_na_ken'],
    ['Mashle', 'mashle'],
    ['Hell’s Paradise', 'jigokuraku'],
    ['Tokyo Revengers', 'tokyo_revengers'],
    ['Akame ga Kill!', 'akame_ga_kill'],
    ['Doro\u00ADhedoro', 'dorohedoro'],
  ],

  // Fantasía y otros mundos
  fantasia: [
    ['Sword Art Online', 'sword_art_online'],
    ['Re:Zero', 'rezero_kara_hajimeru_isekai_seikatsu'],
    ['KonoSuba', 'kono_subarashii_sekai_ni_shukufuku_wo'],
    ['No Game No Life', 'no_game_no_life'],
    ['Overlord', 'overlord'],
    ['Slime', 'tensei_shitara_slime_datta_ken'],
    ['Frieren', 'sousou_no_frieren'],
    ['Made in Abyss', 'made_in_abyss'],
  ],

  // Misterio y tensión
  misterio: [
    ['Death Note', 'death_note'],
    ['Steins;Gate', 'steinsgate'],
    ['Mirai Nikki', 'mirai_nikki'],
    ['Erased', 'boku_dake_ga_inai_machi'],
    ['The Promised Neverland', 'yakusoku_no_neverland'],
    ['Parasyte', 'kiseijuu_sei_no_kakuritsu'],
  ],

  // Deportes
  deportes: [
    ['Slam Dunk', 'slam_dunk'],
    ['Haikyuu!!', 'haikyuu'],
    ['Kuroko no Basket', 'kuroko_no_basket'],
    ['Blue Lock', 'blue_lock'],
    ['Hajime no Ippo', 'hajime_no_ippo'],
  ],

  // Vida normal, amor, música y risas
  vida: [
    ['Spy × Family', 'spy_x_family'],
    ['Oshi no Ko', 'oshi_no_ko'],
    ['Angel Beats!', 'angel_beats'],
    ['Toradora!', 'toradora'],
    ['Kaguya-sama', 'kaguya_sama_wa_kokurasetai_tensai_tachi_no_renai_zunousen'],
    ['Bocchi the Rock!', 'bocchi_the_rock'],
    ['Food Wars', 'shokugeki_no_souma_food_wars'],
    ['Your Lie in April', 'shigatsu_wa_kimi_no_uso'],
    ['Violet Evergarden', 'violet_evergarden'],
  ],
};

export const ANIMES = Object.entries(GRUPOS).flatMap(([grupo, lista]) =>
  lista.map(([nombre, slug, saga, openings]) => ({ nombre, slug, grupo, saga: saga || slug, openings: openings || null })));
