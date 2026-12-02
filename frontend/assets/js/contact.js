// Contact page: icons, stockist enquiry links.
import { icon } from './ui.js?v=20261202b';
import { initStockist } from './stockist.js?v=20261202b';

document.querySelectorAll('[data-icon]').forEach((el) => el.append(icon(el.dataset.icon)));
initStockist(document.getElementById('stockist-card'));
