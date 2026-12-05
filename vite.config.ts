import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rolldownOptions: {
      output: { codeSplitting: {
        groups: [{ name:'wallet-client', test:/[\\/]node_modules[\\/](viem|@noble|@scure|ox|abitype)[\\/]/ }],
      } },
    },
  },
})
