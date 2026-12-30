// 21Board Helper's background page. It only loads the parts. Each part has files of its own, its own row in
// tools/helper.js, and its own name in the messages it takes (b21: 'sites' or 'chrome').
// What the Helper keeps is for this page and the status page only, never for a script in a website. Set first, at every start.
for (const area of ['sync', 'local']) chrome.storage[area].setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }).catch(() => {});
importScripts('origin.js', 'sites/rules.js', 'sites/page.js', 'sites/again.js', 'sites/background.js', 'chrome/format.js', 'chrome/store.js', 'chrome/background.js');
self.sites = B21Sites(chrome, self.B21, B21SiteRules, B21SitePage, B21SiteAgain);
self.boards = self.B21.boards.map(b => B21Board(chrome, Object.assign({ test: self.B21.test }, b), B21Store, B21F));   // (one for each 21Board address)
