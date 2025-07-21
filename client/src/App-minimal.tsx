import quantaFonsLogo from "@assets/logo qf_1753121791973.png";

function MinimalApp() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center">
        <div className="flex items-center justify-center mb-6">
          <img 
            src={quantaFonsLogo} 
            alt="QuantaFONS AI Logo" 
            className="w-16 h-16 mr-4"
          />
          <h1 className="text-4xl font-bold text-gray-900">QuantaFONS AI</h1>
        </div>
        <p className="text-gray-600 mb-8">AI Research Assistant with Media Upload</p>
        <div className="bg-gray-100 p-4 rounded-lg">
          <p className="text-sm text-gray-700">System Status: Online</p>
        </div>
      </div>
    </div>
  );
}

export default MinimalApp;