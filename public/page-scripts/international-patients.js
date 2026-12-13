;(async function () {
  const root = document.querySelector('.source-page-international-patients');
  if (!root) return;
  const { initializeInformationPage } = await import('/page-scripts/information-page.js');
  if (root.isConnected) initializeInformationPage(root);
})();
