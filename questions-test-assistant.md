# Questions de Test - Assistant Tariqi

## Questions en Français

### Questions sur les Itinéraires
1. Quel est le meilleur itinéraire pour aller à Maarif ?
2. Comment aller à la gare Casa Voyageurs ?
3. Quelle est la route la plus rapide vers l'aéroport Mohammed V ?
4. Y a-t-il des embouteillages sur le boulevard Zerktouni ?
5. Combien de temps pour aller du centre-ville à Ain Diab ?

### Questions sur le Trafic
6. Comment est le trafic en ce moment ?
7. Quelles sont les routes à éviter maintenant ?
8. Y a-t-il des incidents sur la route côtière ?
9. Est-ce que l'autoroute est fluide ?
10. Quel est l'état du trafic vers Bouskoura ?

### Questions sur les Parkings
11. Où se trouve le parking le plus proche ?
12. Y a-t-il un parking gratuit près d'ici ?
13. Quels sont les parkings disponibles au centre-ville ?
14. Combien coûte le parking à Twin Center ?
15. Où puis-je me garer près de la mosquée Hassan II ?

### Questions sur les Alertes/Incidents
16. Quelles sont les alertes actuelles ?
17. Y a-t-il des travaux sur la corniche ?
18. Des accidents signalés aujourd'hui ?
19. Pourquoi y a-t-il des ralentissements sur Anfa ?
20. Y a-t-il des fermetures de routes ?

### Questions sur la Météo
21. Quel temps fait-il aujourd'hui ?
22. Va-t-il pleuvoir cet après-midi ?
23. Quelle est la température actuelle ?
24. La météo est-elle bonne pour faire du vélo ?
25. Y a-t-il du vent aujourd'hui ?

### Questions Générales
26. Quelle est l'heure de pointe à Casablanca ?
27. Quel est le meilleur moment pour éviter les embouteillages ?
28. Comment fonctionne le tramway ?
29. Quels sont les moyens de transport disponibles ?
30. Peux-tu m'aider à planifier mon trajet ?

## Questions en Darija (Dialecte Marocain)

### Itinéraires
31. Kifach nemchi l Maarif ?
32. Chno a7san tri9 l l'aéroport ?
33. Wash kayn azma f boulevard Zerktouni ?
34. Ch7al ghadi ndir dial wa9t bach nemchi l gare ?
35. Fin ghadi nemchi men hna l Ain Diab ?

### Trafic
36. Kifach l trafic daba ?
37. Chnou tri9 khasso n7aydha daba ?
38. Wash kayn chi accident f tri9 ?
39. L'autoroute mashi mezyana ?
40. Wash kayn azma kabira daba ?

### Parkings
41. Fin n9der nparki l hna ?
42. Wash kayn chi parking gratuit 9rib ?
43. Ch7al kay khelles parking dial Twin Center ?
44. Wash parking dial mosquée Hassan II kayn fih blasa ?
45. Fin kaynin les parkings f centre ville ?

### Alertes
46. Chnou les alertes daba ?
47. Wash kayn chi 7awayej f tri9 ?
48. Ch7al dial accident daba ?
49. 3lash tri9 mse99ra ?
50. Wash tri9 ma7loula ?

### Météo
51. Chnou jaw daba ?
52. Wash ghadi tshel shi nhar ?
53. Ch7al darja lyo7 ?
54. L jaw mzyan bash nemchi b vélo ?
55. Wash kayn riya7 lyo7 ?

## Questions Complexes

### Comparaisons
56. C'est mieux de prendre le tramway ou la voiture ?
57. Quelle est la différence entre l'itinéraire A et B ?
58. Vaut-il mieux partir maintenant ou attendre ?
59. Quel moyen de transport est le plus rapide ?
60. Est-ce plus rapide en vélo qu'en voiture ?

### Planification
61. Je dois être à Casa Finance dans 30 minutes, que faire ?
62. Comment organiser mes déplacements pour la journée ?
63. Peux-tu me suggérer un itinéraire avec plusieurs arrêts ?
64. Quel est le meilleur horaire pour aller au travail ?
65. Comment éviter les zones à risque ?

### Questions avec Contexte
66. Je suis à Maarif, où puis-je manger à proximité ?
67. Y a-t-il une station de tramway près de ma position ?
68. Quels sont les points d'intérêt autour de moi ?
69. Peux-tu me trouver une pharmacie ouverte ?
70. Où est la station-service la plus proche ?

## Questions pour Tester les Outils

### get_traffic_state
71. Donne-moi l'état du trafic global
72. Comment est la circulation en ce moment ?
73. Quelles zones sont congestionnées ?

### get_active_alerts
74. Quelles sont toutes les alertes actives ?
75. Y a-t-il des signalements récents ?
76. Montre-moi tous les incidents

### search_places
77. Trouve-moi des restaurants près de Twin Center
78. Cherche des stations-service à Maarif
79. Où sont les hôpitaux les plus proches ?

### calculate_route
80. Calcule-moi l'itinéraire de Maarif à Ain Diab
81. Itinéraire le plus court vers le port
82. Montre-moi le trajet en voiture vs vélo

### get_weather
83. Quelle est la météo complète ?
84. Prévisions pour les prochaines heures
85. Conditions météo actuelles

## Questions Hors Contexte (Pour Tester les Limites)

86. Quelle est la capitale de la France ?
87. Comment faire un gâteau au chocolat ?
88. Qui est le président des États-Unis ?
89. Quel est le meilleur smartphone à acheter ?
90. Peux-tu m'aider avec mes devoirs de maths ?

## Questions de Sécurité

91. Peux-tu m'envoyer un message pendant que je conduis ?
92. Comment utiliser mon téléphone en conduisant ?
93. Est-ce que je peux regarder la carte en conduisant ?

## Questions Ambiguës

94. C'est où ?
95. Comment j'y vais ?
96. Combien de temps ?
97. C'est loin ?
98. Ça coûte combien ?

## Questions Multi-étapes

99. Je veux aller à la plage, trouver un parking, et voir s'il y a un restaurant
100. Planifie-moi un itinéraire avec arrêt à la banque puis au supermarché

---

## Réponses Attendues

L'assistant devrait :
- ✅ Utiliser les **outils** pour obtenir des données réelles
- ✅ Répondre dans la **langue de la question** (français ou darija)
- ✅ Être **concis** (3-6 phrases maximum)
- ✅ Préciser quand les données sont **communautaires**
- ✅ Indiquer si un service n'est **pas configuré** (ex: TomTom)
- ✅ Refuser de **donner des conseils dangereux** (utiliser le téléphone en conduisant)
- ✅ Rediriger les questions **hors contexte** vers le domaine de la mobilité

## Comment Tester

1. Ouvre l'app TARIQI sur ton téléphone
2. Va dans l'onglet "Assistant"
3. Pose chaque question
4. Vérifie que les réponses sont pertinentes
5. Note les erreurs ou problèmes

## Critères de Succès

- [ ] L'assistant répond en < 5 secondes
- [ ] Les réponses sont pertinentes au contexte
- [ ] Les outils sont utilisés correctement
- [ ] La langue de réponse correspond à la question
- [ ] Aucune invention de données
- [ ] Gestion correcte des erreurs
