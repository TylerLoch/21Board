// 21Board Helper's background page. It only loads the parts. Each part has files of its own, its own row in
// tools/helper.js, and its own name in the messages it takes (b21: 'sites').
importScripts('origin.js', 'sites/rules.js', 'sites/page.js', 'sites/again.js', 'sites/background.js');
self.sites = B21Sites(chrome, self.B21, B21SiteRules, B21SitePage, B21SiteAgain);
