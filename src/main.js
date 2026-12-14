import { createApp } from 'vue'
import App from './App.vue'

import router from './router'

import './assets/CSS/style.css'

window.addEventListener('auth:expired', () => {
  router.replace({ name: 'login', query: { reason: 'expired' } });
});

createApp(App)
.use(router)
.mount('#app')