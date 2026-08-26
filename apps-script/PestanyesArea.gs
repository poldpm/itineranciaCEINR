/**
 * ============================================================
 * UNA PESTANYA PER ÀREA — amb el detall per dia i hora
 * ------------------------------------------------------------
 * Crea (i manté al dia) una pestanya per cada Àrea d'Informació,
 * amb TOTES les entrades d'aquella àrea ordenades per dia i hora.
 *
 * Serveix igual per al full de la Itinerància CEINR i per al del
 * Parc Natural: llegeix les columnes que hi hagi, siguin les que
 * siguin.
 *
 * ⚠️ SEGURETAT — aquest codi NO ESBORRA MAI CAP DADA:
 *   · La pestanya "Registres" només es LLEGEIX. Mai s'hi escriu.
 *   · Les pestanyes de resums i qualsevol altra pestanya teva NO
 *     es toquen.
 *   · Només reescriu les pestanyes que ha creat ell mateix (les
 *     marca internament). Si troba una pestanya amb el mateix nom
 *     que NO ha creat ell, la deixa estar i t'avisa.
 *   · No esborra pestanyes en cap cas.
 *
 * COM INSTAL·LAR-HO (un sol cop per full)
 *   1. Obre el full → Extensions → Apps Script.
 *   2. Fes "+" → Script, i posa-li de nom "PestanyesArea".
 *      (Així NO toques gens el teu Code.gs actual.)
 *   3. Enganxa tot aquest fitxer i desa.
 *   4. Dalt tria la funció "instalarPestanyesArea" i prem Executa.
 *      Accepta els permisos.
 *   5. Ja està: es crearan les pestanyes i s'aniran actualitzant
 *      soles cada hora.
 *
 * Per refrescar-les a mà: executa "crearPestanyesArea".
 * ============================================================
 */

// Pestanyes que NO s'han de tocar mai (les teves)
var PROTEGIDES = ['Registres', 'Resum per àrea', 'Resum per punt', 'Resum mensual', 'Gràfics'];

// Marca interna per saber quines pestanyes ha creat aquest script
var MARCA_CLAU = 'pestanya_area_generada';

/** EXECUTA AIXÒ UN COP: crea les pestanyes i programa l'actualització horària. */
function instalarPestanyesArea() {
  // Evitem duplicar el trigger d'aquesta funció
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'crearPestanyesArea') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('crearPestanyesArea').timeBased().everyHours(1).create();
  crearPestanyesArea();
}

/**
 * Refà les pestanyes per àrea a partir de "Registres".
 * Només escriu a les seves pròpies pestanyes.
 */
function crearPestanyesArea() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var reg = ss.getSheetByName('Registres');
  if (!reg) {
    avisar_(ss, 'No trobo la pestanya "Registres". No s\'ha fet cap canvi.');
    return;
  }

  var lastRow = reg.getLastRow();
  var lastCol = reg.getLastColumn();
  if (lastRow < 2 || lastCol < 1) {
    avisar_(ss, 'La pestanya "Registres" encara no te dades. No s\'ha fet cap canvi.');
    return;
  }

  // ---- LECTURA (només lectura, mai s'escriu a Registres) ----
  var tot = reg.getRange(1, 1, lastRow, lastCol).getValues();
  var capceleres = tot[0].map(function (h) { return String(h); });

  var idxArea = indexDe_(capceleres, ['àrea', 'area', 'zona']);
  if (idxArea === -1) {
    avisar_(ss, 'No trobo la columna "Àrea" a Registres. No s\'ha fet cap canvi.');
    return;
  }
  var idxData = indexDe_(capceleres, ['data i hora', 'data']);
  var idxId = indexDe_(capceleres, ['id']);

  // Columnes que sortiran a cada pestanya: Data i Hora al davant, i
  // després la resta (sense l'ID tècnic i sense la data original).
  var colsResta = [];
  for (var c = 0; c < capceleres.length; c++) {
    if (c === idxId || c === idxData || c === idxArea) continue;
    colsResta.push(c);
  }
  var capsSortida = ['Data', 'Hora'].concat(colsResta.map(function (c) { return capceleres[c]; }));

  // ---- AGRUPACIÓ PER ÀREA ----
  var perArea = {};
  for (var r = 1; r < tot.length; r++) {
    var fila = tot[r];
    var teAlgunaCosa = fila.some(function (v) { return v !== '' && v !== null; });
    if (!teAlgunaCosa) continue;

    var area = String(fila[idxArea] || '(sense area)').trim() || '(sense area)';
    if (!perArea[area]) perArea[area] = [];

    var data = (idxData !== -1) ? fila[idxData] : null;
    var quan = aData_(data);

    perArea[area].push({
      ordre: quan ? quan.getTime() : 0,
      quan: quan,
      resta: colsResta.map(function (c) { return fila[c]; })
    });
  }

  // ---- ESCRIPTURA (només a pestanyes pròpies) ----
  var tz = ss.getSpreadsheetTimeZone() || 'Europe/Madrid';
  var fetes = [];
  var saltades = [];

  Object.keys(perArea).sort().forEach(function (area) {
    var nom = nomPestanya_(area);

    // Mai tocar les pestanyes protegides
    if (PROTEGIDES.indexOf(nom) !== -1) { saltades.push(nom + ' (nom reservat)'); return; }

    var sh = ss.getSheetByName(nom);
    if (sh && !esNostra_(sh)) {
      // Ja existeix una pestanya amb aquest nom que NO hem creat nosaltres:
      // no la toquem sota cap concepte.
      saltades.push(nom + ' (ja existia; no s\'ha tocat)');
      return;
    }

    try {
      if (!sh) {
        sh = ss.insertSheet(nom);
        sh.addDeveloperMetadata(MARCA_CLAU, 'si');
      }

      var registres = perArea[area].slice().sort(function (a, b) { return a.ordre - b.ordre; });

      var matriu = registres.map(function (it) {
        var dataTxt = it.quan ? Utilities.formatDate(it.quan, tz, 'dd/MM/yyyy') : '';
        var horaTxt = it.quan ? Utilities.formatDate(it.quan, tz, 'HH:mm') : '';
        return [dataTxt, horaTxt].concat(it.resta);
      });

      // Netegem NOMÉS aquesta pestanya nostra i hi tornem a escriure
      sh.clearContents();
      sh.getRange(1, 1, 1, capsSortida.length).setValues([capsSortida]);
      if (matriu.length > 0) {
        sh.getRange(2, 1, matriu.length, capsSortida.length).setValues(matriu);
      }

      // Format
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, capsSortida.length)
        .setFontWeight('bold').setBackground('#0097b2').setFontColor('white');
      sh.getRange(1, 1).setNote(
        'Pestanya generada automaticament a partir de "Registres".\n' +
        'No hi escriguis res: es refa sola cada hora.\n' +
        'Ultima actualitzacio: ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm')
      );
      ajustar_(sh, capsSortida.length);

      fetes.push(nom + ' (' + matriu.length + ')');
    } catch (err) {
      saltades.push(nom + ' (error: ' + err + ')');
    }
  });

  var msg = 'Pestanyes per area actualitzades: ' + (fetes.length ? fetes.join(', ') : 'cap');
  if (saltades.length) msg += ' · No tocades: ' + saltades.join(', ');
  avisar_(ss, msg);
}

// ---------- Utilitats ----------

/** Índex de la primera capçalera que coincideixi (sense accents/majúscules). */
function indexDe_(capceleres, noms) {
  for (var i = 0; i < capceleres.length; i++) {
    var n = String(capceleres[i]).toLowerCase().trim();
    if (noms.indexOf(n) !== -1) return i;
  }
  return -1;
}

/** Converteix el valor de la cel·la a Date, o null si no es pot. */
function aData_(v) {
  if (!v) return null;
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return isNaN(v.getTime()) ? null : v;
  }
  var d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

/** Nom de pestanya vàlid a partir del nom d'àrea. */
function nomPestanya_(area) {
  var nom = String(area).replace(/^AI\s+/i, '').trim();
  nom = nom.replace(/[\\\/\?\*\[\]:]/g, '-');
  nom = nom.replace(/^'+|'+$/g, '').trim();
  if (nom.length > 90) nom = nom.substring(0, 90);
  return nom || 'Sense area';
}

/** Aquesta pestanya l'hem creada nosaltres? */
function esNostra_(sh) {
  try {
    var md = sh.getDeveloperMetadata();
    for (var i = 0; i < md.length; i++) {
      if (md[i].getKey() === MARCA_CLAU) return true;
    }
  } catch (e) { /* si no es pot llegir, per seguretat diem que NO */ }
  return false;
}

function ajustar_(sh, nCols) {
  try {
    sh.autoResizeColumns(1, nCols);
    for (var c = 1; c <= nCols; c++) {
      var a = sh.getColumnWidth(c);
      sh.setColumnWidth(c, Math.min(a + 16, 320));
    }
  } catch (e) { /* el format és secundari */ }
}

function avisar_(ss, text) {
  console.log(text);
  try { ss.toast(text, 'Pestanyes per area', 8); } catch (e) { /* sense interficie */ }
}
