/// App-wide string constants — i18n-ready (PRD §6).
abstract final class AppStrings {
  static const appName = 'Shop OS';

  // Auth
  static const loginTitle = 'Sign in';
  static const loginSubtitle = 'Use your registered phone number';
  static const loginTrustLine =
      'Secure OTP login · Billing works offline on Android';
  static const phoneHint = 'Phone number';
  static const otpHint = 'Enter OTP';
  static const sendOtp = 'Send OTP';
  static const verifyOtp = 'Verify';
  static const invalidPhone = 'Enter a valid 10-digit phone number';
  static const invalidOtp = 'Enter the 6-digit OTP';
  static const devOtpHint = 'Dev OTP: 123456 (requires API + seed data)';

  // Errors
  static const networkError = 'No internet connection. Try again.';
  static const serverError = 'Something went wrong. Please try again.';
  static const sessionExpired = 'Session expired. Please sign in again.';
  static const retry = 'Try again';

  // Home
  static const ownerDashboard = 'Dashboard';
  static const ownerPos = 'Sales';
  static const dashboardGreetingMorning = 'Good morning';
  static const dashboardGreetingAfternoon = 'Good afternoon';
  static const dashboardGreetingEvening = 'Good evening';
  static const dashboardSubtitle = 'What needs your attention today';
  static const staffPos = 'Billing';
  static const shiftSummary = 'Shift Summary';
  static const signOut = 'Sign out';

  // Dashboard
  static const todaySales = 'Today\'s sales';
  static const lowStock = 'Low stock';
  static const supplierDues = 'Supplier dues';
  static const lowStockAlert = 'Needs reorder';
  static const quickActions = 'Quick actions';
  static const openBilling = 'New bill';
  static const viewProducts = 'Products';
  static const viewReports = 'Reports';
  static const allClear = 'All clear';
  static const allClearSubtitle = 'No stock alerts or supplier dues';
  static const moreModules = 'More';
  static const comingSoon = 'Web only';
  static const productsTitle = 'Products';
  static const navHome = 'Home';
  static const navProducts = 'Products';
  static const navSales = 'Sales';
  static const navReports = 'Reports';
  static const navProfile = 'Profile';
  static const navStock = 'Stock';
  static const navMore = 'More';
  static const moreTitle = 'More';
  static const profileTitle = 'Profile';
  static const profileSubtitle = 'Account and app settings';
  static const reportsTitle = 'Reports';
  static const reportsSubtitle = 'Today\'s sales summary';
  static const noProductsOnline = 'No products found';
  static const productsWebHint =
      'Add products from the web back-office, then sync for POS billing.';
  static const syncPosCache = 'Sync POS cache';
  static const posCacheSynced = 'POS product cache updated';
  static const posCacheSyncFailed = 'Could not sync POS cache';
  static const searchHint = 'Search…';

  // POS
  static const searchProducts = 'Search product name or SKU';
  static const filterAll = 'All';
  static const filterRecent = 'Recent';
  static const noProductsInCache = 'No products in cache';
  static const cartEmpty = 'Tap a product to add';
  static const clearCart = 'Clear';
  static const completeSale = 'Complete sale';
  static const confirmSale = 'Confirm sale';
  static const cashComplete = 'Cash · complete';
  static const otherPayment = 'UPI / Card';
  static const expandCart = 'Show cart';
  static const collapseCart = 'Hide cart';
  static const paymentCash = 'Cash';
  static const paymentUpi = 'UPI';
  static const paymentCard = 'Card';
  static const saleSaved = 'Bill saved';
  static const saleSavedOffline = 'Bill saved. Will sync when online.';
  static const unsyncedHint = 'Bills will upload automatically when online.';
  static const offlineBanner =
      'You\'re offline. Billing still works — bills sync when connected.';
}
