const Footer = () => {
    return (
      <footer className="mt-20 py-8 bg-gradient-to-r from-gray-900 to-blue-900 text-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-2xl font-bold mb-4">Gram Samadhan</h3>
              <p className="text-gray-300">
                Empowering villages through community voting and transparent governance.
              </p>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-300 hover:text-white">How It Works</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">FAQ</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Privacy Policy</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Terms of Service</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">Contact Us</h4>
              <ul className="space-y-2">
                <li className="text-gray-300">Email: support@gramsamadhan.in</li>
                <li className="text-gray-300">Phone: 1800-XXX-XXXX</li>
                <li className="text-gray-300">Address: Village Office, Amarapur</li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">Download App</h4>
              <div className="space-y-3">
                <button className="w-full bg-black text-white py-2 rounded-lg flex items-center justify-center space-x-2">
                  <span>📱</span>
                  <span>Google Play</span>
                </button>
                <button className="w-full bg-black text-white py-2 rounded-lg flex items-center justify-center space-x-2">
                  <span>📱</span>
                  <span>App Store</span>
                </button>
              </div>
            </div>
          </div>
          
          <div className="mt-8 pt-8 border-t border-gray-700 text-center text-gray-400">
            <p>© 2024 Gram Samadhan. All rights reserved.</p>
            <p className="mt-2">Made with ❤️ for Indian Villages</p>
          </div>
        </div>
      </footer>
    )
  }
  
  export default Footer