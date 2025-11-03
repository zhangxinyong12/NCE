import { GithubOutlined } from '@ant-design/icons'

function Footer() {
  return (
    <footer className="py-8 mt-10 border-t border-warm-200">
      <div className="text-center text-brown-500">
        <a
          href="https://github.com/zhangxinyong12/NCE"
          target="_blank"
          rel="noopener"
          className="text-brown-500 no-underline hover:text-brown-700 transition-colors"
        >
          <GithubOutlined /> GitHub
        </a>
      </div>
    </footer>
  )
}

export default Footer

