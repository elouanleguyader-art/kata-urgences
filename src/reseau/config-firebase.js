/**
 * Configuration du projet Firebase du groupe (cahier des charges, section 22).
 *
 * Tant que CONFIG_FIREBASE vaut null, le jeu reste en mode développement : les appareils sont des onglets du même
 * navigateur (canal local), sans Internet. Pour jouer sur de vrais téléphones, remplacer null par l'objet
 * « firebaseConfig » que donne la console Firebase (Paramètres du projet > Vos applications > application Web).
 * Il doit contenir databaseURL : sans elle, le jeu reste en mode développement.
 *
 * Ces valeurs ne sont pas secrètes : elles désignent le projet, et tout navigateur qui ouvre le jeu les reçoit.
 * Ce qui protège la base, ce sont ses règles (firebase/database.rules.json).
 *
 * Pour forcer le mode développement alors que la configuration est remplie, ajouter ?reseau=local à l'adresse.
 */

// Projet « kata-urgences » créé le 02/12/2026 (offre gratuite Spark, base en Belgique, europe-west1).
export const CONFIG_FIREBASE = {
  apiKey: 'AIzaSyAzZv1jtxb5peyuM5q3euzlGotvif7B-Yc',
  authDomain: 'kata-urgences.firebaseapp.com',
  databaseURL: 'https://kata-urgences-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'kata-urgences',
  storageBucket: 'kata-urgences.firebasestorage.app',
  messagingSenderId: '250557118565',
  appId: '1:250557118565:web:0207429411501ed6a92e8c',
};
