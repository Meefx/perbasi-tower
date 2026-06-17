import './styles.css';
import { PerbasiTowerApp } from './world/PerbasiTowerApp';

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('App root was not found.');
}

const app = new PerbasiTowerApp(root);
app.start();
