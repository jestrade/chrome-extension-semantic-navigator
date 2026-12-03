chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});
chrome.action.onClicked.addListener(async (tab) => {
  if (tab && tab.id != null) {
    await chrome.sidePanel.open({ tabId: tab.id });
  }
});