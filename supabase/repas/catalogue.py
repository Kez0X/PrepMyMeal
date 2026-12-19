"""Catalogue PrepMyMeal : ingrédients et recettes.

Toutes les quantités des recettes sont en grammes POUR UNE PORTION DE LUKA
(environ 200 g de féculents crus et 200 g de viande ou de poisson).
L'application multiplie ensuite (Luka soir + Luka midi + copine ≈ 2,7 portions).

Valeurs nutritionnelles : pour 100 g, produit cru, ordres de grandeur (tables Ciqual/étiquettes).
Prix : moyenne supermarché France, en € par kg, approximatifs.

Contraintes : pas de porc, produits laitiers sans lactose, pas épicé.

Lancer `python3 -I catalogue.py > seed.sql` pour générer le SQL.
"""

# clé: (nom, rayon, kcal, prot, gluc, lip, prix €/kg, poids d'une unité en g ou None, placard?)
I = {
    # Féculents
    "pates": ("Pâtes", "Féculents", 355, 12.5, 71, 1.5, 1.6, None, False),
    "spaghetti": ("Spaghetti", "Féculents", 355, 12.5, 71, 1.5, 1.6, None, False),
    "riz": ("Riz basmati", "Féculents", 350, 8, 78, 0.8, 2.6, None, False),
    "semoule": ("Semoule moyenne", "Féculents", 360, 12, 73, 1.5, 2.0, None, False),
    "pdt": ("Pommes de terre", "Fruits & légumes", 77, 2, 17, 0.1, 1.5, None, False),
    "patate_douce": ("Patates douces", "Fruits & légumes", 86, 1.6, 20, 0.1, 3.0, None, False),
    "gnocchi": ("Gnocchi frais", "Frais", 150, 4, 33, 0.3, 4.0, None, False),
    "bun": ("Pains burger", "Boulangerie", 270, 9, 48, 4, 5.5, 75, False),
    "tortilla": ("Tortillas de blé", "Boulangerie", 300, 8.5, 50, 7, 6.0, 60, False),
    # Viandes et poissons
    "poulet": ("Filets de poulet", "Viande & poisson", 110, 23, 0, 1.5, 11.0, None, False),
    "cuisse": ("Hauts de cuisse de poulet désossés", "Viande & poisson", 150, 19, 0, 8, 9.0, None, False),
    "dinde": ("Escalopes de dinde", "Viande & poisson", 105, 23, 0, 1.5, 11.0, None, False),
    "boeuf": ("Bœuf haché 5 %", "Viande & poisson", 125, 21, 0, 5, 12.0, None, False),
    "steak_hache": ("Steaks hachés 5 %", "Viande & poisson", 125, 21, 0, 5, 12.0, 125, False),
    "saumon": ("Pavés de saumon frais", "Viande & poisson", 200, 20, 0, 13, 22.0, 125, False),
    "cabillaud": ("Dos de cabillaud (surgelé)", "Surgelés", 80, 18, 0, 0.7, 13.0, None, False),
    "crevettes": ("Crevettes décortiquées (surgelées)", "Surgelés", 90, 20, 0, 1, 16.0, None, False),
    "thon": ("Thon au naturel (boîte, égoutté)", "Épicerie", 115, 26, 0, 1, 14.0, None, False),
    "oeuf": ("Œufs", "Frais", 145, 12.5, 0.7, 10, 5.0, 60, False),
    # Frais sans lactose
    "skyr": ("Skyr / yaourt grec sans lactose", "Frais", 65, 10, 4, 0.5, 5.0, None, False),
    "creme": ("Crème légère sans lactose", "Frais", 160, 2.5, 4, 15, 6.0, None, False),
    "lait": ("Lait sans lactose", "Frais", 46, 3.3, 4.8, 1.6, 1.3, None, False),
    "parmesan": ("Parmesan (naturellement sans lactose)", "Frais", 390, 33, 0, 28, 20.0, None, False),
    "mozza": ("Mozzarella râpée sans lactose", "Frais", 250, 18, 1, 19, 13.0, None, False),
    "cheddar": ("Cheddar affiné en tranches", "Frais", 400, 25, 0.5, 33, 13.0, 20, False),
    "beurre": ("Beurre doux", "Frais", 740, 0.7, 0.6, 82, 10.0, None, False),
    "pesto": ("Pesto vert", "Épicerie", 450, 5, 6, 45, 13.0, None, False),
    # Épicerie
    "passata": ("Coulis de tomate (passata)", "Épicerie", 30, 1.3, 5, 0.2, 2.0, None, False),
    "tomates_conc": ("Tomates concassées (boîte)", "Épicerie", 25, 1.2, 4, 0.2, 2.0, None, False),
    "concentre": ("Concentré de tomate", "Épicerie", 85, 4.5, 14, 0.5, 6.0, None, False),
    "coco": ("Lait de coco allégé", "Épicerie", 75, 0.6, 2.5, 7, 5.0, None, False),
    "cacahuete": ("Beurre de cacahuète", "Épicerie", 600, 25, 15, 50, 9.0, None, False),
    "haricots_rouges": ("Haricots rouges (boîte, égouttés)", "Épicerie", 110, 7.5, 16, 0.5, 3.0, None, False),
    "pois_chiches": ("Pois chiches (boîte, égouttés)", "Épicerie", 120, 7, 17, 2.5, 3.0, None, False),
    "mais": ("Maïs doux (boîte)", "Épicerie", 80, 2.5, 15, 1.2, 4.0, None, False),
    "cornflakes": ("Corn flakes nature", "Épicerie", 380, 7, 84, 1, 5.0, None, False),
    "miel": ("Miel", "Épicerie", 320, 0.3, 80, 0, 10.0, None, False),
    "soja": ("Sauce soja", "Épicerie", 55, 8, 5, 0.1, 6.0, None, False),
    "cornichons": ("Cornichons", "Épicerie", 15, 0.5, 2, 0.2, 6.0, None, False),
    # Fruits et légumes
    "oignon": ("Oignons", "Fruits & légumes", 40, 1, 9, 0.1, 2.0, 100, False),
    "ail": ("Ail", "Fruits & légumes", 140, 6, 30, 0.5, 8.0, 5, False),
    "poivron": ("Poivrons", "Fruits & légumes", 30, 1, 6, 0.3, 4.0, 150, False),
    "courgette": ("Courgettes", "Fruits & légumes", 17, 1.2, 3, 0.3, 2.5, 250, False),
    "carotte": ("Carottes", "Fruits & légumes", 41, 0.9, 10, 0.2, 1.5, 100, False),
    "champignons": ("Champignons de Paris", "Fruits & légumes", 22, 3, 3, 0.3, 4.5, None, False),
    "tomate": ("Tomates", "Fruits & légumes", 18, 0.9, 3.5, 0.2, 3.0, 120, False),
    "tomates_cerises": ("Tomates cerises", "Fruits & légumes", 20, 1, 4, 0.2, 6.0, None, False),
    "salade": ("Salade (sachet)", "Fruits & légumes", 15, 1.3, 2, 0.2, 6.0, None, False),
    "avocat": ("Avocats", "Fruits & légumes", 160, 2, 9, 15, 7.0, 150, False),
    "citron": ("Citrons", "Fruits & légumes", 30, 1, 9, 0.3, 4.0, 100, False),
    "epinards": ("Épinards (surgelés)", "Surgelés", 23, 2.9, 3.6, 0.4, 3.5, None, False),
    "brocoli": ("Brocoli (surgelé)", "Surgelés", 34, 2.8, 7, 0.4, 3.0, None, False),
    "haricots_verts": ("Haricots verts (surgelés)", "Surgelés", 31, 1.8, 7, 0.2, 3.0, None, False),
    "petits_pois": ("Petits pois (surgelés)", "Surgelés", 80, 5.4, 14, 0.4, 3.0, None, False),
    "concombre": ("Concombre", "Fruits & légumes", 15, 0.7, 3.6, 0.1, 2.5, 300, False),
    # Placard (à vérifier, non compté dans le coût)
    "huile": ("Huile d'olive", "Placard", 900, 0, 0, 100, 0, None, True),
    "garam": ("Garam masala", "Placard", 0, 0, 0, 0, 0, None, True),
    "paprika": ("Paprika doux", "Placard", 0, 0, 0, 0, 0, None, True),
    "curry": ("Curry doux", "Placard", 0, 0, 0, 0, 0, None, True),
    "cumin": ("Cumin", "Placard", 0, 0, 0, 0, 0, None, True),
    "ras": ("Ras el hanout doux", "Placard", 0, 0, 0, 0, 0, None, True),
    "herbes": ("Herbes de Provence", "Placard", 0, 0, 0, 0, 0, None, True),
    "bouillon": ("Bouillon cube", "Placard", 0, 0, 0, 0, 0, None, True),
    "moutarde": ("Moutarde", "Placard", 0, 0, 0, 0, 0, None, True),
    "ketchup": ("Ketchup", "Placard", 0, 0, 0, 0, 0, None, True),
    "maizena": ("Maïzena", "Placard", 0, 0, 0, 0, 0, None, True),
    "gingembre": ("Gingembre en poudre", "Placard", 0, 0, 0, 0, 0, None, True),
}

# Recettes : (slug, nom, saison, temps min, tags, ingrédients {clé: g/portion Luka}, étapes)
R = [
    ("butter-chicken", "Butter chicken doux & riz basmati", "toute", 35, ["poulet", "riz", "favori"],
     {"poulet": 200, "riz": 200, "oignon": 50, "ail": 5, "concentre": 25, "passata": 100, "creme": 40, "beurre": 8, "garam": 0, "gingembre": 0, "skyr": 40},
     ["Couper le poulet en morceaux, mélanger avec le skyr, le garam masala et le gingembre. Laisser reposer pendant la cuisson du riz.",
      "Cuire le riz.",
      "Faire fondre le beurre, faire revenir l'oignon et l'ail émincés 3 min.",
      "Ajouter le poulet mariné et le saisir 5 min.",
      "Ajouter le concentré et le coulis de tomate, mijoter 12 min à feu doux.",
      "Hors du feu, ajouter la crème. Servir avec le riz."]),
    ("poulet-satay", "Poulet satay (cacahuète) & riz", "toute", 25, ["poulet", "riz"],
     {"poulet": 200, "riz": 200, "cacahuete": 20, "soja": 15, "miel": 8, "coco": 60, "brocoli": 120, "ail": 5},
     ["Cuire le riz. Cuire le brocoli à la vapeur ou au micro-ondes.",
      "Saisir le poulet en lamelles avec l'ail 6-7 min.",
      "Mélanger beurre de cacahuète, sauce soja, miel et lait de coco ; verser sur le poulet et laisser épaissir 3 min.",
      "Servir sur le riz avec le brocoli."]),
    ("bolognaise-proteinee", "Spaghetti bolognaise protéinée", "toute", 35, ["boeuf", "pates", "favori"],
     {"spaghetti": 200, "boeuf": 200, "oignon": 50, "carotte": 60, "ail": 5, "tomates_conc": 150, "concentre": 15, "parmesan": 15, "herbes": 0},
     ["Faire revenir l'oignon, la carotte râpée et l'ail.",
      "Ajouter le bœuf haché et le faire dorer en l'émiettant.",
      "Ajouter tomates concassées, concentré et herbes ; mijoter 20 min.",
      "Cuire les spaghetti, servir avec la sauce et le parmesan râpé."]),
    ("pates-saumon-epinards", "Pâtes crémeuses saumon & épinards", "toute", 25, ["saumon", "pates", "favori"],
     {"pates": 200, "saumon": 180, "epinards": 100, "creme": 50, "parmesan": 10, "citron": 20, "ail": 5},
     ["Cuire les pâtes.",
      "Saisir le saumon coupé en dés 4 min, réserver.",
      "Faire revenir l'ail et les épinards jusqu'à ce qu'ils soient fondus.",
      "Ajouter la crème, le jus de citron et le parmesan, puis le saumon et les pâtes. Mélanger.",
      "Astuce Luka : ajouter quelques tranches de saumon fumé dans ton assiette seulement."]),
    ("burger-maison-potatoes", "Burger maison & potatoes au four", "toute", 40, ["boeuf", "pdt", "burger"],
     {"bun": 75, "steak_hache": 200, "cheddar": 20, "pdt": 300, "tomate": 40, "salade": 15, "oignon": 20, "skyr": 30, "ketchup": 0, "moutarde": 0, "cornichons": 15, "huile": 5, "paprika": 0},
     ["Couper les pommes de terre en quartiers, mélanger avec l'huile et le paprika, cuire 30 min à 210 °C.",
      "Sauce : skyr + ketchup + moutarde + cornichons hachés.",
      "Cuire les steaks à la poêle, poser le cheddar en fin de cuisson.",
      "Toaster les pains, monter les burgers avec la sauce, la salade, la tomate et l'oignon."]),
    ("burger-poulet-croustillant", "Burger poulet croustillant & potatoes", "toute", 40, ["poulet", "pdt", "burger"],
     {"bun": 75, "poulet": 180, "cornflakes": 20, "oeuf": 30, "cheddar": 20, "pdt": 300, "salade": 15, "tomate": 40, "skyr": 30, "moutarde": 0, "paprika": 0, "huile": 5},
     ["Lancer les potatoes au four (210 °C, 30 min) avec l'huile et le paprika.",
      "Aplatir les filets de poulet, les passer dans l'œuf battu puis dans les corn flakes écrasés.",
      "Cuire au four 15-18 min avec les potatoes.",
      "Monter les burgers : sauce skyr-moutarde, salade, tomate, poulet, cheddar."]),
    ("hachis-parmentier", "Hachis parmentier léger", "hiver", 50, ["boeuf", "pdt", "hiver"],
     {"boeuf": 200, "pdt": 450, "lait": 60, "beurre": 5, "oignon": 50, "carotte": 50, "concentre": 10, "parmesan": 10},
     ["Cuire les pommes de terre épluchées à l'eau 20 min, écraser avec le lait chaud et le beurre.",
      "Faire revenir l'oignon et la carotte râpée, ajouter le bœuf et le concentré, cuire 8 min.",
      "Dans un plat : viande, puis purée, parmesan par-dessus.",
      "Gratiner 15 min à 200 °C."]),
    ("poulet-roti-grenailles", "Cuisses de poulet paprika, grenailles & haricots verts", "hiver", 45, ["poulet", "pdt", "hiver"],
     {"cuisse": 200, "pdt": 400, "haricots_verts": 150, "huile": 8, "paprika": 0, "ail": 5, "herbes": 0},
     ["Couper les pommes de terre en deux, mélanger avec l'huile, l'ail, le paprika et les herbes.",
      "Ajouter les hauts de cuisse sur la plaque, cuire 35-40 min à 200 °C.",
      "Cuire les haricots verts à la vapeur 10 min et servir."]),
    ("gratin-pates-thon", "Gratin de pâtes au thon & tomate", "hiver", 35, ["thon", "pates", "hiver"],
     {"pates": 200, "thon": 150, "passata": 150, "mozza": 30, "oignon": 40, "herbes": 0},
     ["Cuire les pâtes un peu fermes.",
      "Mélanger pâtes, thon émietté, coulis, oignon revenu et herbes.",
      "Mettre dans un plat, couvrir de mozzarella, gratiner 15 min à 200 °C."]),
    ("saumon-teriyaki", "Saumon teriyaki, riz & brocoli", "toute", 25, ["saumon", "riz"],
     {"saumon": 180, "riz": 200, "brocoli": 150, "soja": 20, "miel": 10, "ail": 5, "gingembre": 0, "maizena": 0},
     ["Cuire le riz et le brocoli.",
      "Mélanger sauce soja, miel, ail, gingembre et une pincée de maïzena dans un peu d'eau.",
      "Saisir le saumon 3 min par face, verser la sauce et laisser napper 1-2 min.",
      "Servir sur le riz avec le brocoli."]),
    ("chili-doux", "Chili con carne doux & riz", "hiver", 40, ["boeuf", "riz", "hiver"],
     {"boeuf": 180, "riz": 180, "haricots_rouges": 80, "mais": 40, "tomates_conc": 150, "oignon": 50, "poivron": 60, "cumin": 0, "paprika": 0},
     ["Faire revenir oignon et poivron.",
      "Ajouter le bœuf et le dorer, puis le cumin et le paprika (pas de piment).",
      "Ajouter tomates, haricots rouges et maïs ; mijoter 20 min.",
      "Servir avec le riz."]),
    ("couscous-poulet", "Couscous express poulet & légumes", "hiver", 35, ["poulet", "semoule", "hiver"],
     {"poulet": 200, "semoule": 200, "pois_chiches": 60, "carotte": 80, "courgette": 100, "oignon": 40, "tomates_conc": 100, "ras": 0, "bouillon": 0, "huile": 5},
     ["Faire dorer le poulet en morceaux avec l'oignon et le ras el hanout.",
      "Ajouter carottes, courgettes, tomates, pois chiches et un bouillon (300 ml) ; mijoter 20 min.",
      "Préparer la semoule avec de l'eau bouillante et un filet d'huile.",
      "Servir la semoule arrosée de bouillon avec le poulet et les légumes."]),
    ("wraps-poulet-avocat", "Wraps poulet croustillant & avocat", "toute", 25, ["poulet", "avocat"],
     {"tortilla": 180, "poulet": 200, "cornflakes": 15, "avocat": 60, "salade": 20, "tomate": 60, "skyr": 40, "citron": 10, "paprika": 0},
     ["Paner les lamelles de poulet dans les corn flakes écrasés au paprika, cuire 15 min à 200 °C.",
      "Écraser l'avocat avec le citron ; mélanger le skyr avec un peu de sel et de citron.",
      "Garnir les tortillas : avocat, salade, tomate, poulet, sauce skyr. Rouler."]),
    ("gnocchi-poulet-pesto", "Gnocchi poêlés, poulet & pesto", "toute", 20, ["poulet", "gnocchi"],
     {"gnocchi": 300, "poulet": 200, "pesto": 20, "tomates_cerises": 80, "parmesan": 10, "huile": 5},
     ["Saisir le poulet en dés, réserver.",
      "Poêler les gnocchi dans l'huile 6-8 min jusqu'à ce qu'ils soient dorés.",
      "Ajouter le poulet, les tomates cerises coupées et le pesto, mélanger 2 min.",
      "Parsemer de parmesan."]),
    ("riz-cantonais-proteine", "Riz cantonais protéiné", "toute", 25, ["dinde", "riz", "oeufs"],
     {"riz": 180, "dinde": 120, "crevettes": 80, "oeuf": 60, "petits_pois": 60, "oignon": 30, "soja": 15, "huile": 5},
     ["Cuire le riz (idéalement la veille).",
      "Faire revenir la dinde en dés et l'oignon, ajouter les crevettes et les petits pois.",
      "Ajouter le riz, faire sauter 3 min, puis les œufs battus en remuant.",
      "Assaisonner avec la sauce soja."]),
    ("curry-cabillaud-coco", "Curry doux de cabillaud au lait de coco & riz", "toute", 25, ["poisson", "riz"],
     {"cabillaud": 220, "riz": 200, "coco": 80, "tomates_conc": 80, "epinards": 80, "oignon": 40, "curry": 0, "ail": 5},
     ["Cuire le riz.",
      "Faire revenir oignon, ail et curry doux, ajouter tomates et lait de coco, mijoter 8 min.",
      "Ajouter les épinards puis le cabillaud en morceaux, cuire 6 min à couvert.",
      "Servir avec le riz."]),
    ("carbonara-dinde", "Carbonara sans porc (dinde) ", "toute", 20, ["dinde", "pates"],
     {"spaghetti": 200, "dinde": 160, "oeuf": 60, "parmesan": 25, "creme": 20, "oignon": 30},
     ["Cuire les spaghetti.",
      "Faire dorer la dinde en petits dés avec l'oignon.",
      "Battre l'œuf avec le parmesan et la crème.",
      "Hors du feu, mélanger pâtes chaudes, dinde et sauce, ajouter un peu d'eau de cuisson pour lier."]),
    ("bowl-patate-douce", "Bowl poulet, patate douce & avocat", "hiver", 35, ["poulet", "avocat", "hiver"],
     {"patate_douce": 400, "poulet": 200, "avocat": 60, "mais": 40, "concombre": 60, "skyr": 40, "paprika": 0, "huile": 5, "citron": 10},
     ["Couper la patate douce en cubes, mélanger avec l'huile et le paprika, cuire 25 min à 210 °C.",
      "Saisir le poulet en lamelles.",
      "Assembler : patate douce, poulet, avocat, maïs, concombre, sauce skyr-citron."]),
]


def q(s):
    return "'" + s.replace("'", "''") + "'"


def main():
    out = ["-- Généré par catalogue.py : ne pas modifier à la main", "begin;",
           "delete from repas.recipe_ingredients; delete from repas.recipes; delete from repas.ingredients;"]
    for key, (name, aisle, kcal, p, c, f, price, unit_g, pantry) in I.items():
        out.append(
            "insert into repas.ingredients (key, name, aisle, kcal, protein, carbs, fat, price_per_kg, unit_grams, pantry) values "
            f"({q(key)}, {q(name)}, {q(aisle)}, {kcal}, {p}, {c}, {f}, {price}, {unit_g if unit_g else 'null'}, {str(pantry).lower()});")
    for slug, name, season, minutes, tags, ings, steps in R:
        for k in ings:
            assert k in I, f"ingrédient inconnu {k} dans {slug}"
        tags_sql = "array[" + ",".join(q(t) for t in tags) + "]::text[]"
        steps_sql = "array[" + ",".join(q(s) for s in steps) + "]::text[]"
        out.append(f"insert into repas.recipes (slug, name, season, minutes, tags, steps) values ({q(slug)}, {q(name.strip())}, {q(season)}, {minutes}, {tags_sql}, {steps_sql});")
        for i, (k, g) in enumerate(ings.items()):
            out.append(f"insert into repas.recipe_ingredients (recipe_slug, ingredient_key, grams, position) values ({q(slug)}, {q(k)}, {g}, {i});")
    out.append("commit;")
    print("\n".join(out))


if __name__ == "__main__":
    main()
