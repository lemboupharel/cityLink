import 'dart:async';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:path_provider/path_provider.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    await InAppWebViewController.setWebContentsDebuggingEnabled(true);
  }

  if (!kIsWeb && (Platform.isAndroid || Platform.isIOS)) {
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
    ));
  }

  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'citiLink',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1A73E8)),
        useMaterial3: true,
      ),
      home: const WebviewScreen(),
    );
  }
}

class WebviewScreen extends StatefulWidget {
  const WebviewScreen({super.key});

  @override
  State<WebviewScreen> createState() => _WebviewScreenState();
}

class _WebviewScreenState extends State<WebviewScreen> {
  final GlobalKey webViewKey = GlobalKey();
  InAppWebViewController? webViewController;
  PullToRefreshController? pullToRefreshController;
  double progress = 0;
  bool isLoading = true;
  String? errorMessage;
  int retryCount = 0;

  final String targetUrl = "https://pharel.duckdns.org";

  @override
  void initState() {
    super.initState();
    _requestInitialPermissions();
    _initPullToRefresh();
  }

  Future<void> _requestInitialPermissions() async {
    if (!kIsWeb && (Platform.isAndroid || Platform.isIOS)) {
      await [
        Permission.camera,
        Permission.location,
        Permission.microphone,
        Permission.photos,
        Permission.storage,
      ].request();
    }
  }

  void _initPullToRefresh() {
    // ONLY for mobile
    if (!kIsWeb && (Platform.isAndroid || Platform.isIOS)) {
      pullToRefreshController = PullToRefreshController(
        settings: PullToRefreshSettings(
          color: Colors.blue,
        ),
        onRefresh: () async {
          if (Platform.isAndroid) {
            webViewController?.reload();
          } else if (Platform.isIOS) {
            webViewController?.loadUrl(
                urlRequest: URLRequest(url: await webViewController?.getUrl()));
          }
        },
      );
    } else {
      pullToRefreshController = null;
    }
  }

  @override
  Widget build(BuildContext context) {
    // Minimalistic approach for Linux to avoid Hero/PopScope conflicts
    if (!kIsWeb && Platform.isLinux) {
      return Scaffold(
        body: _buildWebView(),
      );
    }

    return Scaffold(
      body: (!kIsWeb && Platform.isAndroid)
          ? PopScope(
              canPop: false,
              onPopInvokedWithResult: (didPop, result) async {
                if (didPop) return;
                if (webViewController != null && await webViewController!.canGoBack()) {
                  webViewController!.goBack();
                } else {
                  SystemNavigator.pop();
                }
              },
              child: _buildMainStack(),
            )
          : _buildMainStack(),
    );
  }

  Widget _buildMainStack() {
    return SafeArea(
      top: false,
      child: _buildWebView(),
    );
  }

  Widget _buildWebView() {
    return Stack(
      children: [
        InAppWebView(
          // No GlobalKey on Linux to test stability
          key: (Platform.isLinux) ? null : webViewKey,
          initialUrlRequest: URLRequest(url: WebUri(targetUrl)),
          initialSettings: InAppWebViewSettings(
            javaScriptEnabled: true,
            domStorageEnabled: true,
            databaseEnabled: true,
            cacheEnabled: true,
            javaScriptCanOpenWindowsAutomatically: true,
            userAgent: "CityLinkApp/1.0",
            geolocationEnabled: true,
            // More basic settings for Linux
            transparentBackground: true,
          ),
          pullToRefreshController: pullToRefreshController,
          onWebViewCreated: (controller) {
            webViewController = controller;
            debugPrint("WEBVIEW_CREATED");
          },
          onGeolocationPermissionsShowPrompt: (controller, origin) async {
            return GeolocationPermissionShowPromptResponse(
              origin: origin,
              allow: true,
              retain: true,
            );
          },
          onPermissionRequest: (controller, request) async {
            return PermissionResponse(
              resources: request.resources,
              action: PermissionResponseAction.GRANT,
            );
          },
          onLoadStart: (controller, url) {
            debugPrint("WEBVIEW_LOAD_START: $url");
            setState(() {
              isLoading = true;
            });
          },
          onLoadStop: (controller, url) {
            debugPrint("WEBVIEW_LOAD_STOP: $url");
            pullToRefreshController?.endRefreshing();
            setState(() {
              isLoading = false;
              progress = 1.0;
            });
          },
          onProgressChanged: (controller, progress) {
            if (progress == 100) {
              pullToRefreshController?.endRefreshing();
            }
            setState(() {
              this.progress = progress / 100;
              if (progress == 100) {
                isLoading = false;
              }
            });
          },
          onReceivedServerTrustAuthRequest: (controller, challenge) async {
            return ServerTrustAuthResponse(action: ServerTrustAuthResponseAction.PROCEED);
          },
            onReceivedError: (controller, request, error) {
              debugPrint("WEBVIEW_ERROR (URL: ${request.url}): ${error.description} (${error.type})");
              
              if (request.isForMainFrame ?? true) {
                if (retryCount < 3) {
                  retryCount++;
                  debugPrint("Retrying connection (Attempt $retryCount)...");
                  Future.delayed(const Duration(seconds: 2), () {
                    webViewController?.reload();
                  });
                } else {
                  pullToRefreshController?.endRefreshing();
                  setState(() {
                    isLoading = false;
                    errorMessage = "Network Error: ${error.description}. Please check your connection.";
                  });
                }
              }
            },
            onReceivedHttpError: (controller, request, errorResponse) {
              debugPrint("WEBVIEW_HTTP_ERROR (URL: ${request.url}): ${errorResponse.statusCode}");
            },
          ),
        if (isLoading && progress < 1.0)
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: LinearProgressIndicator(
              value: progress,
              backgroundColor: Colors.white.withOpacity(0.5),
              valueColor: AlwaysStoppedAnimation<Color>(Theme.of(context).primaryColor),
            ),
          ),
        if (errorMessage != null)
          _buildErrorOverlay(),
      ],
    );
  }

  Widget _buildErrorOverlay() {
    return Container(
      color: Colors.white,
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline, color: Colors.red, size: 60),
            const SizedBox(height: 16),
            Text(errorMessage!, textAlign: TextAlign.center),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () {
                setState(() {
                  errorMessage = null;
                  isLoading = true;
                });
                webViewController?.reload();
              },
              child: const Text("Retry"),
            ),
          ],
        ),
      ),
    );
  }
}
