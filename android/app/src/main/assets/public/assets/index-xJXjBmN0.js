// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
		key = keys[i];
		if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
			get: ((k) => from[k]).bind(null, key),
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// node_modules/scheduler/cjs/scheduler.production.js
/**
* @license React
* scheduler.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_scheduler_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	function push(heap, node) {
		var index = heap.length;
		heap.push(node);
		a: for (; 0 < index;) {
			var parentIndex = index - 1 >>> 1, parent = heap[parentIndex];
			if (0 < compare(parent, node)) heap[parentIndex] = node, heap[index] = parent, index = parentIndex;
			else break a;
		}
	}
	function peek(heap) {
		return 0 === heap.length ? null : heap[0];
	}
	function pop(heap) {
		if (0 === heap.length) return null;
		var first = heap[0], last = heap.pop();
		if (last !== first) {
			heap[0] = last;
			a: for (var index = 0, length = heap.length, halfLength = length >>> 1; index < halfLength;) {
				var leftIndex = 2 * (index + 1) - 1, left = heap[leftIndex], rightIndex = leftIndex + 1, right = heap[rightIndex];
				if (0 > compare(left, last)) rightIndex < length && 0 > compare(right, left) ? (heap[index] = right, heap[rightIndex] = last, index = rightIndex) : (heap[index] = left, heap[leftIndex] = last, index = leftIndex);
				else if (rightIndex < length && 0 > compare(right, last)) heap[index] = right, heap[rightIndex] = last, index = rightIndex;
				else break a;
			}
		}
		return first;
	}
	function compare(a, b) {
		var diff = a.sortIndex - b.sortIndex;
		return 0 !== diff ? diff : a.id - b.id;
	}
	exports.unstable_now = void 0;
	if ("object" === typeof performance && "function" === typeof performance.now) {
		var localPerformance = performance;
		exports.unstable_now = function() {
			return localPerformance.now();
		};
	} else {
		var localDate = Date, initialTime = localDate.now();
		exports.unstable_now = function() {
			return localDate.now() - initialTime;
		};
	}
	var taskQueue = [];
	var timerQueue = [];
	var taskIdCounter = 1;
	var currentTask = null;
	var currentPriorityLevel = 3;
	var isPerformingWork = !1;
	var isHostCallbackScheduled = !1;
	var isHostTimeoutScheduled = !1;
	var needsPaint = !1;
	var localSetTimeout = "function" === typeof setTimeout ? setTimeout : null;
	var localClearTimeout = "function" === typeof clearTimeout ? clearTimeout : null;
	var localSetImmediate = "undefined" !== typeof setImmediate ? setImmediate : null;
	function advanceTimers(currentTime) {
		for (var timer = peek(timerQueue); null !== timer;) {
			if (null === timer.callback) pop(timerQueue);
			else if (timer.startTime <= currentTime) pop(timerQueue), timer.sortIndex = timer.expirationTime, push(taskQueue, timer);
			else break;
			timer = peek(timerQueue);
		}
	}
	function handleTimeout(currentTime) {
		isHostTimeoutScheduled = !1;
		advanceTimers(currentTime);
		if (!isHostCallbackScheduled) if (null !== peek(taskQueue)) isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline());
		else {
			var firstTimer = peek(timerQueue);
			null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
		}
	}
	var isMessageLoopRunning = !1;
	var taskTimeoutID = -1;
	var frameInterval = 5;
	var startTime = -1;
	function shouldYieldToHost() {
		return needsPaint ? !0 : exports.unstable_now() - startTime < frameInterval ? !1 : !0;
	}
	function performWorkUntilDeadline() {
		needsPaint = !1;
		if (isMessageLoopRunning) {
			var currentTime = exports.unstable_now();
			startTime = currentTime;
			var hasMoreWork = !0;
			try {
				a: {
					isHostCallbackScheduled = !1;
					isHostTimeoutScheduled && (isHostTimeoutScheduled = !1, localClearTimeout(taskTimeoutID), taskTimeoutID = -1);
					isPerformingWork = !0;
					var previousPriorityLevel = currentPriorityLevel;
					try {
						b: {
							advanceTimers(currentTime);
							for (currentTask = peek(taskQueue); null !== currentTask && !(currentTask.expirationTime > currentTime && shouldYieldToHost());) {
								var callback = currentTask.callback;
								if ("function" === typeof callback) {
									currentTask.callback = null;
									currentPriorityLevel = currentTask.priorityLevel;
									var continuationCallback = callback(currentTask.expirationTime <= currentTime);
									currentTime = exports.unstable_now();
									if ("function" === typeof continuationCallback) {
										currentTask.callback = continuationCallback;
										advanceTimers(currentTime);
										hasMoreWork = !0;
										break b;
									}
									currentTask === peek(taskQueue) && pop(taskQueue);
									advanceTimers(currentTime);
								} else pop(taskQueue);
								currentTask = peek(taskQueue);
							}
							if (null !== currentTask) hasMoreWork = !0;
							else {
								var firstTimer = peek(timerQueue);
								null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
								hasMoreWork = !1;
							}
						}
						break a;
					} finally {
						currentTask = null, currentPriorityLevel = previousPriorityLevel, isPerformingWork = !1;
					}
					hasMoreWork = void 0;
				}
			} finally {
				hasMoreWork ? schedulePerformWorkUntilDeadline() : isMessageLoopRunning = !1;
			}
		}
	}
	var schedulePerformWorkUntilDeadline;
	if ("function" === typeof localSetImmediate) schedulePerformWorkUntilDeadline = function() {
		localSetImmediate(performWorkUntilDeadline);
	};
	else if ("undefined" !== typeof MessageChannel) {
		var channel = new MessageChannel(), port = channel.port2;
		channel.port1.onmessage = performWorkUntilDeadline;
		schedulePerformWorkUntilDeadline = function() {
			port.postMessage(null);
		};
	} else schedulePerformWorkUntilDeadline = function() {
		localSetTimeout(performWorkUntilDeadline, 0);
	};
	function requestHostTimeout(callback, ms) {
		taskTimeoutID = localSetTimeout(function() {
			callback(exports.unstable_now());
		}, ms);
	}
	exports.unstable_IdlePriority = 5;
	exports.unstable_ImmediatePriority = 1;
	exports.unstable_LowPriority = 4;
	exports.unstable_NormalPriority = 3;
	exports.unstable_Profiling = null;
	exports.unstable_UserBlockingPriority = 2;
	exports.unstable_cancelCallback = function(task) {
		task.callback = null;
	};
	exports.unstable_forceFrameRate = function(fps) {
		0 > fps || 125 < fps ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : frameInterval = 0 < fps ? Math.floor(1e3 / fps) : 5;
	};
	exports.unstable_getCurrentPriorityLevel = function() {
		return currentPriorityLevel;
	};
	exports.unstable_next = function(eventHandler) {
		switch (currentPriorityLevel) {
			case 1:
			case 2:
			case 3:
				var priorityLevel = 3;
				break;
			default: priorityLevel = currentPriorityLevel;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_requestPaint = function() {
		needsPaint = !0;
	};
	exports.unstable_runWithPriority = function(priorityLevel, eventHandler) {
		switch (priorityLevel) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: priorityLevel = 3;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_scheduleCallback = function(priorityLevel, callback, options) {
		var currentTime = exports.unstable_now();
		"object" === typeof options && null !== options ? (options = options.delay, options = "number" === typeof options && 0 < options ? currentTime + options : currentTime) : options = currentTime;
		switch (priorityLevel) {
			case 1:
				var timeout = -1;
				break;
			case 2:
				timeout = 250;
				break;
			case 5:
				timeout = 1073741823;
				break;
			case 4:
				timeout = 1e4;
				break;
			default: timeout = 5e3;
		}
		timeout = options + timeout;
		priorityLevel = {
			id: taskIdCounter++,
			callback,
			priorityLevel,
			startTime: options,
			expirationTime: timeout,
			sortIndex: -1
		};
		options > currentTime ? (priorityLevel.sortIndex = options, push(timerQueue, priorityLevel), null === peek(taskQueue) && priorityLevel === peek(timerQueue) && (isHostTimeoutScheduled ? (localClearTimeout(taskTimeoutID), taskTimeoutID = -1) : isHostTimeoutScheduled = !0, requestHostTimeout(handleTimeout, options - currentTime))) : (priorityLevel.sortIndex = timeout, push(taskQueue, priorityLevel), isHostCallbackScheduled || isPerformingWork || (isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline())));
		return priorityLevel;
	};
	exports.unstable_shouldYield = shouldYieldToHost;
	exports.unstable_wrapCallback = function(callback) {
		var parentPriorityLevel = currentPriorityLevel;
		return function() {
			var previousPriorityLevel = currentPriorityLevel;
			currentPriorityLevel = parentPriorityLevel;
			try {
				return callback.apply(this, arguments);
			} finally {
				currentPriorityLevel = previousPriorityLevel;
			}
		};
	};
}));
// node_modules/scheduler/index.js
var require_scheduler = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_scheduler_production();
}));
// node_modules/react/cjs/react.production.js
/**
* @license React
* react.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var ReactNoopUpdateQueue = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	};
	var assign = Object.assign;
	var emptyObject = {};
	function Component(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	Component.prototype.isReactComponent = {};
	Component.prototype.setState = function(partialState, callback) {
		if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, partialState, callback, "setState");
	};
	Component.prototype.forceUpdate = function(callback) {
		this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
	};
	function ComponentDummy() {}
	ComponentDummy.prototype = Component.prototype;
	function PureComponent(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
	pureComponentPrototype.constructor = PureComponent;
	assign(pureComponentPrototype, Component.prototype);
	pureComponentPrototype.isPureReactComponent = !0;
	var isArrayImpl = Array.isArray;
	function noop() {}
	var ReactSharedInternals = {
		H: null,
		A: null,
		T: null,
		S: null
	};
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	function ReactElement(type, key, props) {
		var refProp = props.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== refProp ? refProp : null,
			props
		};
	}
	function cloneAndReplaceKey(oldElement, newKey) {
		return ReactElement(oldElement.type, newKey, oldElement.props);
	}
	function isValidElement(object) {
		return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
	}
	function escape(key) {
		var escaperLookup = {
			"=": "=0",
			":": "=2"
		};
		return "$" + key.replace(/[=:]/g, function(match) {
			return escaperLookup[match];
		});
	}
	var userProvidedKeyEscapeRegex = /\/+/g;
	function getElementKey(element, index) {
		return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
	}
	function resolveThenable(thenable) {
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected": throw thenable.reason;
			default: switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(function(fulfilledValue) {
				"pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
			}, function(error) {
				"pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			})), thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected": throw thenable.reason;
			}
		}
		throw thenable;
	}
	function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
		var type = typeof children;
		if ("undefined" === type || "boolean" === type) children = null;
		var invokeCallback = !1;
		if (null === children) invokeCallback = !0;
		else switch (type) {
			case "bigint":
			case "string":
			case "number":
				invokeCallback = !0;
				break;
			case "object": switch (children.$$typeof) {
				case REACT_ELEMENT_TYPE:
				case REACT_PORTAL_TYPE:
					invokeCallback = !0;
					break;
				case REACT_LAZY_TYPE: return invokeCallback = children._init, mapIntoArray(invokeCallback(children._payload), array, escapedPrefix, nameSoFar, callback);
			}
		}
		if (invokeCallback) return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
			return c;
		})) : null != callback && (isValidElement(callback) && (callback = cloneAndReplaceKey(callback, escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(userProvidedKeyEscapeRegex, "$&/") + "/") + invokeCallback)), array.push(callback)), 1;
		invokeCallback = 0;
		var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
		if (isArrayImpl(children)) for (var i = 0; i < children.length; i++) nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if (i = getIteratorFn(children), "function" === typeof i) for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done;) nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if ("object" === type) {
			if ("function" === typeof children.then) return mapIntoArray(resolveThenable(children), array, escapedPrefix, nameSoFar, callback);
			array = String(children);
			throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead.");
		}
		return invokeCallback;
	}
	function mapChildren(children, func, context) {
		if (null == children) return children;
		var result = [], count = 0;
		mapIntoArray(children, result, "", "", function(child) {
			return func.call(context, child, count++);
		});
		return result;
	}
	function lazyInitializer(payload) {
		if (-1 === payload._status) {
			var ctor = payload._result, thenable = ctor();
			thenable.then(function(moduleObject) {
				if (0 === payload._status || -1 === payload._status) payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
			}, function(error) {
				if (0 === payload._status || -1 === payload._status) payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			});
			-1 === payload._status && (payload._status = 0, payload._result = thenable);
		}
		if (1 === payload._status) return payload._result.default;
		throw payload._result;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	function startTransition(scope) {
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		try {
			var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
		} catch (error) {
			reportGlobalError(error);
		} finally {
			null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function addTransitionType(type) {
		var transition = ReactSharedInternals.T;
		if (null !== transition) {
			var transitionTypes = transition.types;
			null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
		} else startTransition(addTransitionType.bind(null, type));
	}
	var Children = {
		map: mapChildren,
		forEach: function(children, forEachFunc, forEachContext) {
			mapChildren(children, function() {
				forEachFunc.apply(this, arguments);
			}, forEachContext);
		},
		count: function(children) {
			var n = 0;
			mapChildren(children, function() {
				n++;
			});
			return n;
		},
		toArray: function(children) {
			return mapChildren(children, function(child) {
				return child;
			}) || [];
		},
		only: function(children) {
			if (!isValidElement(children)) throw Error("React.Children.only expected to receive a single React element child.");
			return children;
		}
	};
	exports.Activity = REACT_ACTIVITY_TYPE;
	exports.Children = Children;
	exports.Component = Component;
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.Profiler = REACT_PROFILER_TYPE;
	exports.PureComponent = PureComponent;
	exports.StrictMode = REACT_STRICT_MODE_TYPE;
	exports.Suspense = REACT_SUSPENSE_TYPE;
	exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
	exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
	exports.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(size) {
			return ReactSharedInternals.H.useMemoCache(size);
		}
	};
	exports.addTransitionType = addTransitionType;
	exports.cache = function(fn) {
		return function() {
			return fn.apply(null, arguments);
		};
	};
	exports.cacheSignal = function() {
		return null;
	};
	exports.cloneElement = function(element, config, children) {
		if (null === element || void 0 === element) throw Error("The argument must be a React element, but you passed " + element + ".");
		var props = assign({}, element.props), key = element.key;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
		var propName = arguments.length - 2;
		if (1 === propName) props.children = children;
		else if (1 < propName) {
			for (var childArray = Array(propName), i = 0; i < propName; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		return ReactElement(element.type, key, props);
	};
	exports.createContext = function(defaultValue) {
		defaultValue = {
			$$typeof: REACT_CONTEXT_TYPE,
			_currentValue: defaultValue,
			_currentValue2: defaultValue,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		};
		defaultValue.Provider = defaultValue;
		defaultValue.Consumer = {
			$$typeof: REACT_CONSUMER_TYPE,
			_context: defaultValue
		};
		return defaultValue;
	};
	exports.createElement = function(type, config, children) {
		var propName, props = {}, key = null;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config[propName]);
		var childrenLength = arguments.length - 2;
		if (1 === childrenLength) props.children = children;
		else if (1 < childrenLength) {
			for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		if (type && type.defaultProps) for (propName in childrenLength = type.defaultProps, childrenLength) void 0 === props[propName] && (props[propName] = childrenLength[propName]);
		return ReactElement(type, key, props);
	};
	exports.createRef = function() {
		return { current: null };
	};
	exports.forwardRef = function(render) {
		return {
			$$typeof: REACT_FORWARD_REF_TYPE,
			render
		};
	};
	exports.isValidElement = isValidElement;
	exports.lazy = function(ctor) {
		return {
			$$typeof: REACT_LAZY_TYPE,
			_payload: {
				_status: -1,
				_result: ctor
			},
			_init: lazyInitializer
		};
	};
	exports.memo = function(type, compare) {
		return {
			$$typeof: REACT_MEMO_TYPE,
			type,
			compare: void 0 === compare ? null : compare
		};
	};
	exports.startTransition = startTransition;
	exports.unstable_useCacheRefresh = function() {
		return ReactSharedInternals.H.useCacheRefresh();
	};
	exports.use = function(usable) {
		return ReactSharedInternals.H.use(usable);
	};
	exports.useActionState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useActionState(action, initialState, permalink);
	};
	exports.useCallback = function(callback, deps) {
		return ReactSharedInternals.H.useCallback(callback, deps);
	};
	exports.useContext = function(Context) {
		return ReactSharedInternals.H.useContext(Context);
	};
	exports.useDebugValue = function() {};
	exports.useDeferredValue = function(value, initialValue) {
		return ReactSharedInternals.H.useDeferredValue(value, initialValue);
	};
	exports.useEffect = function(create, deps) {
		return ReactSharedInternals.H.useEffect(create, deps);
	};
	exports.useEffectEvent = function(callback) {
		return ReactSharedInternals.H.useEffectEvent(callback);
	};
	exports.useId = function() {
		return ReactSharedInternals.H.useId();
	};
	exports.useImperativeHandle = function(ref, create, deps) {
		return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
	};
	exports.useInsertionEffect = function(create, deps) {
		return ReactSharedInternals.H.useInsertionEffect(create, deps);
	};
	exports.useLayoutEffect = function(create, deps) {
		return ReactSharedInternals.H.useLayoutEffect(create, deps);
	};
	exports.useMemo = function(create, deps) {
		return ReactSharedInternals.H.useMemo(create, deps);
	};
	exports.useOptimistic = function(passthrough, reducer) {
		return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
	};
	exports.useReducer = function(reducer, initialArg, init) {
		return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
	};
	exports.useRef = function(initialValue) {
		return ReactSharedInternals.H.useRef(initialValue);
	};
	exports.useState = function(initialState) {
		return ReactSharedInternals.H.useState(initialState);
	};
	exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
		return ReactSharedInternals.H.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	};
	exports.useTransition = function() {
		return ReactSharedInternals.H.useTransition();
	};
	exports.version = "19.3.1";
}));
// node_modules/react/index.js
var require_react = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_production();
}));
// node_modules/react-dom/cjs/react-dom.production.js
/**
* @license React
* react-dom.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var React = require_react();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function noop() {}
	var Internals = {
		d: {
			f: noop,
			r: function() {
				throw Error(formatProdErrorMessage(522));
			},
			D: noop,
			C: noop,
			L: noop,
			m: noop,
			X: noop,
			S: noop,
			M: noop
		},
		p: 0,
		findDOMNode: null
	};
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var REACT_OPTIMISTIC_KEY = Symbol.for("react.optimistic_key");
	function createPortal$1(children, containerInfo, implementation) {
		var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
		return {
			$$typeof: REACT_PORTAL_TYPE,
			key: null == key ? null : key === REACT_OPTIMISTIC_KEY ? REACT_OPTIMISTIC_KEY : "" + key,
			children,
			containerInfo,
			implementation
		};
	}
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function getCrossOriginStringAs(as, input) {
		if ("font" === as) return "";
		if ("string" === typeof input) return "use-credentials" === input ? input : "";
	}
	exports.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = Internals;
	exports.browser = function(reason) {
		return {
			$$typeof: REACT_RECOVERABLE_TYPE,
			_reason: reason
		};
	};
	exports.createPortal = function(children, container) {
		var key = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
		if (!container || 1 !== container.nodeType && 9 !== container.nodeType && 11 !== container.nodeType) throw Error(formatProdErrorMessage(299));
		return createPortal$1(children, container, null, key);
	};
	exports.flushSync = function(fn) {
		var previousTransition = ReactSharedInternals.T, previousUpdatePriority = Internals.p;
		try {
			if (ReactSharedInternals.T = null, Internals.p = 2, fn) return fn();
		} finally {
			ReactSharedInternals.T = previousTransition, Internals.p = previousUpdatePriority, Internals.d.f();
		}
	};
	exports.preconnect = function(href, options) {
		"string" === typeof href && (options ? (options = options.crossOrigin, options = "string" === typeof options ? "use-credentials" === options ? options : "" : void 0) : options = null, Internals.d.C(href, options));
	};
	exports.prefetchDNS = function(href) {
		"string" === typeof href && Internals.d.D(href);
	};
	exports.preinit = function(href, options) {
		if ("string" === typeof href && options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin), integrity = "string" === typeof options.integrity ? options.integrity : void 0, fetchPriority = "string" === typeof options.fetchPriority ? options.fetchPriority : void 0;
			"style" === as ? Internals.d.S(href, "string" === typeof options.precedence ? options.precedence : void 0, {
				crossOrigin,
				integrity,
				fetchPriority
			}) : "script" === as && Internals.d.X(href, {
				crossOrigin,
				integrity,
				fetchPriority,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0
			});
		}
	};
	exports.preinitModule = function(href, options) {
		if ("string" === typeof href) if ("object" === typeof options && null !== options) {
			if (null == options.as || "script" === options.as) {
				var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
				Internals.d.M(href, {
					crossOrigin,
					integrity: "string" === typeof options.integrity ? options.integrity : void 0,
					nonce: "string" === typeof options.nonce ? options.nonce : void 0,
					fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
				});
			}
		} else options ?? Internals.d.M(href);
	};
	exports.preload = function(href, options) {
		if ("string" === typeof href && "object" === typeof options && null !== options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin);
			Internals.d.L(href, as, {
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				type: "string" === typeof options.type ? options.type : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0,
				referrerPolicy: "string" === typeof options.referrerPolicy ? options.referrerPolicy : void 0,
				imageSrcSet: "string" === typeof options.imageSrcSet ? options.imageSrcSet : void 0,
				imageSizes: "string" === typeof options.imageSizes ? options.imageSizes : void 0,
				media: "string" === typeof options.media ? options.media : void 0
			});
		}
	};
	exports.preloadModule = function(href, options) {
		if ("string" === typeof href) if (options) {
			var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
			Internals.d.m(href, {
				as: "string" === typeof options.as && "script" !== options.as ? options.as : void 0,
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
			});
		} else Internals.d.m(href);
	};
	exports.requestFormReset = function(form) {
		Internals.d.r(form);
	};
	exports.unstable_batchedUpdates = function(fn, a) {
		return fn(a);
	};
	exports.useFormState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useFormState(action, initialState, permalink);
	};
	exports.useFormStatus = function() {
		return ReactSharedInternals.H.useHostTransitionStatus();
	};
	exports.version = "19.3.1";
}));
// node_modules/react-dom/index.js
var require_react_dom = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_production();
}));
// node_modules/react-dom/cjs/react-dom-client.production.js
/**
* @license React
* react-dom-client.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_client_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scheduler = require_scheduler();
	var React = require_react();
	var ReactDOM = require_react_dom();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function isValidContainer(node) {
		return !(!node || 1 !== node.nodeType && 9 !== node.nodeType && 11 !== node.nodeType);
	}
	function getNearestMountedFiber(fiber) {
		for (var node = fiber, nextNode = node; nextNode && !nextNode.alternate;) node = nextNode, 0 !== (node.flags & 4098) && (fiber = node.return), nextNode = node.return;
		for (; node.return;) node = node.return;
		return 3 === node.tag ? fiber : null;
	}
	function getSuspenseInstanceFromFiber(fiber) {
		if (13 === fiber.tag) {
			var suspenseState = fiber.memoizedState;
			null === suspenseState && (fiber = fiber.alternate, null !== fiber && (suspenseState = fiber.memoizedState));
			if (null !== suspenseState) return suspenseState.dehydrated;
		}
		return null;
	}
	function getActivityInstanceFromFiber(fiber) {
		if (31 === fiber.tag) {
			var activityState = fiber.memoizedState;
			null === activityState && (fiber = fiber.alternate, null !== fiber && (activityState = fiber.memoizedState));
			if (null !== activityState) return activityState.dehydrated;
		}
		return null;
	}
	function assertIsMounted(fiber) {
		if (getNearestMountedFiber(fiber) !== fiber) throw Error(formatProdErrorMessage(188));
	}
	function findCurrentFiberUsingSlowPath(fiber) {
		var alternate = fiber.alternate;
		if (!alternate) {
			alternate = getNearestMountedFiber(fiber);
			if (null === alternate) throw Error(formatProdErrorMessage(188));
			return alternate !== fiber ? null : fiber;
		}
		for (var a = fiber, b = alternate;;) {
			var parentA = a.return;
			if (null === parentA) break;
			var parentB = parentA.alternate;
			if (null === parentB) {
				b = parentA.return;
				if (null !== b) {
					a = b;
					continue;
				}
				break;
			}
			if (parentA.child === parentB.child) {
				for (parentB = parentA.child; parentB;) {
					if (parentB === a) return assertIsMounted(parentA), fiber;
					if (parentB === b) return assertIsMounted(parentA), alternate;
					parentB = parentB.sibling;
				}
				throw Error(formatProdErrorMessage(188));
			}
			if (a.return !== b.return) a = parentA, b = parentB;
			else {
				for (var didFindChild = !1, child$0 = parentA.child; child$0;) {
					if (child$0 === a) {
						didFindChild = !0;
						a = parentA;
						b = parentB;
						break;
					}
					if (child$0 === b) {
						didFindChild = !0;
						b = parentA;
						a = parentB;
						break;
					}
					child$0 = child$0.sibling;
				}
				if (!didFindChild) {
					for (child$0 = parentB.child; child$0;) {
						if (child$0 === a) {
							didFindChild = !0;
							a = parentB;
							b = parentA;
							break;
						}
						if (child$0 === b) {
							didFindChild = !0;
							b = parentB;
							a = parentA;
							break;
						}
						child$0 = child$0.sibling;
					}
					if (!didFindChild) throw Error(formatProdErrorMessage(189));
				}
			}
			if (a.alternate !== b) throw Error(formatProdErrorMessage(190));
		}
		if (3 !== a.tag) throw Error(formatProdErrorMessage(188));
		return a.stateNode.current === a ? fiber : alternate;
	}
	function findCurrentHostFiberImpl(node) {
		var tag = node.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
		for (node = node.child; null !== node;) {
			tag = findCurrentHostFiberImpl(node);
			if (null !== tag) return tag;
			node = node.sibling;
		}
		return null;
	}
	function traverseVisibleInstancesAndTextInstances(child, searchWithinHosts, fn, a, b, c) {
		for (; null !== child;) {
			if ((5 === child.tag || 27 === child.tag || 6 === child.tag) && fn(child, a, b, c) || (22 !== child.tag || null === child.memoizedState) && (searchWithinHosts || 5 !== child.tag && 27 !== child.tag) && traverseVisibleInstancesAndTextInstances(child.child, searchWithinHosts, fn, a, b, c)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getFragmentParentInstanceOrContainerFiber(fiber) {
		for (fiber = fiber.return; null !== fiber;) {
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) return fiber;
			fiber = fiber.return;
		}
		return null;
	}
	function fiberIsPortaledIntoHost(fiber) {
		var foundPortalParent = !1;
		for (fiber = fiber.return; null !== fiber;) {
			4 === fiber.tag && (foundPortalParent = !0);
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) break;
			fiber = fiber.return;
		}
		return foundPortalParent;
	}
	function getFragmentInstanceOrTextInstanceSiblings(fiber) {
		var result = [null, null], parentHostFiber = getFragmentParentInstanceOrContainerFiber(fiber);
		if (null === parentHostFiber) return result;
		findFragmentInstanceOrTextInstanceSiblings(result, fiber, parentHostFiber.child, { foundSelf: !1 });
		return result;
	}
	function findFragmentInstanceOrTextInstanceSiblings(result, self, child, state) {
		for (; null !== child;) {
			if (child === self) state.foundSelf = !0;
			else if (5 === child.tag || 27 === child.tag || 6 === child.tag) {
				if (state.foundSelf) return result[1] = child, !0;
				result[0] = child;
			} else if ((22 !== child.tag || null === child.memoizedState) && findFragmentInstanceOrTextInstanceSiblings(result, self, child.child, state)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getInstanceFromHostFiber(fiber) {
		switch (fiber.tag) {
			case 5:
			case 27:
			case 6: return fiber.stateNode;
			case 3: return fiber.stateNode.containerInfo;
			default: throw Error(formatProdErrorMessage(559));
		}
	}
	var searchTarget = null;
	var searchBoundary = null;
	function isFiberPrecedingCheck(child, target, boundary) {
		return child === boundary ? !0 : child === target ? (searchTarget = child, !0) : !1;
	}
	function isFiberFollowingCheck(child, target, boundary) {
		return child === boundary ? (searchBoundary = child, !1) : child === target ? (null !== searchBoundary && (searchTarget = child), !0) : !1;
	}
	function getParentForFragmentAncestors(inst) {
		if (null === inst) return null;
		do
			inst = null === inst ? null : inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag && 3 !== inst.tag);
		return inst ? inst : null;
	}
	function getLowestCommonAncestor(instA, instB, getParent) {
		for (var depthA = 0, tempA = instA; tempA; tempA = getParent(tempA)) depthA++;
		tempA = 0;
		for (var tempB = instB; tempB; tempB = getParent(tempB)) tempA++;
		for (; 0 < depthA - tempA;) instA = getParent(instA), depthA--;
		for (; 0 < tempA - depthA;) instB = getParent(instB), tempA--;
		for (; depthA--;) {
			if (instA === instB || null !== instB && instA === instB.alternate) return instA;
			instA = getParent(instA);
			instB = getParent(instB);
		}
		return null;
	}
	var assign = Object.assign;
	var REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element");
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_LEGACY_HIDDEN_TYPE = Symbol.for("react.legacy_hidden");
	var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");
	function getComponentNameFromType(type) {
		if (null == type) return null;
		if ("function" === typeof type) return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
		if ("string" === typeof type) return type;
		switch (type) {
			case REACT_FRAGMENT_TYPE: return "Fragment";
			case REACT_PROFILER_TYPE: return "Profiler";
			case REACT_STRICT_MODE_TYPE: return "StrictMode";
			case REACT_SUSPENSE_TYPE: return "Suspense";
			case REACT_SUSPENSE_LIST_TYPE: return "SuspenseList";
			case REACT_ACTIVITY_TYPE: return "Activity";
			case REACT_VIEW_TRANSITION_TYPE: return "ViewTransition";
		}
		if ("object" === typeof type) switch (type.$$typeof) {
			case REACT_PORTAL_TYPE: return "Portal";
			case REACT_CONTEXT_TYPE: return type.displayName || "Context";
			case REACT_CONSUMER_TYPE: return (type._context.displayName || "Context") + ".Consumer";
			case REACT_FORWARD_REF_TYPE:
				var innerType = type.render;
				type = type.displayName;
				type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
				return type;
			case REACT_MEMO_TYPE: return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
			case REACT_LAZY_TYPE:
				innerType = type._payload;
				type = type._init;
				try {
					return getComponentNameFromType(type(innerType));
				} catch (x) {}
		}
		return null;
	}
	var isArrayImpl = Array.isArray;
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var ReactDOMSharedInternals = ReactDOM.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var sharedNotPendingObject = {
		pending: !1,
		data: null,
		method: null,
		action: null
	};
	var valueStack = [];
	var index = -1;
	function createCursor(defaultValue) {
		return { current: defaultValue };
	}
	function pop(cursor) {
		0 > index || (cursor.current = valueStack[index], valueStack[index] = null, index--);
	}
	function push(cursor, value) {
		index++;
		valueStack[index] = cursor.current;
		cursor.current = value;
	}
	var contextStackCursor = createCursor(null);
	var contextFiberStackCursor = createCursor(null);
	var rootInstanceStackCursor = createCursor(null);
	var hostTransitionProviderCursor = createCursor(null);
	function pushHostContainer(fiber, nextRootInstance) {
		push(rootInstanceStackCursor, nextRootInstance);
		push(contextFiberStackCursor, fiber);
		push(contextStackCursor, null);
		switch (nextRootInstance.nodeType) {
			case 9:
			case 11:
				fiber = (fiber = nextRootInstance.documentElement) ? (fiber = fiber.namespaceURI) ? getOwnHostContext(fiber) : 0 : 0;
				break;
			default: if (fiber = nextRootInstance.tagName, nextRootInstance = nextRootInstance.namespaceURI) nextRootInstance = getOwnHostContext(nextRootInstance), fiber = getChildHostContextProd(nextRootInstance, fiber);
			else switch (fiber) {
				case "svg":
					fiber = 1;
					break;
				case "math":
					fiber = 2;
					break;
				default: fiber = 0;
			}
		}
		pop(contextStackCursor);
		push(contextStackCursor, fiber);
	}
	function popHostContainer() {
		pop(contextStackCursor);
		pop(contextFiberStackCursor);
		pop(rootInstanceStackCursor);
	}
	function pushHostContext(fiber) {
		var stateHook = fiber.memoizedState;
		null !== stateHook && (HostTransitionContext._currentValue = stateHook.memoizedState, push(hostTransitionProviderCursor, fiber));
		stateHook = contextStackCursor.current;
		var JSCompiler_inline_result = getChildHostContextProd(stateHook, fiber.type);
		stateHook !== JSCompiler_inline_result && (push(contextFiberStackCursor, fiber), push(contextStackCursor, JSCompiler_inline_result));
	}
	function popHostContext(fiber) {
		contextFiberStackCursor.current === fiber && (pop(contextStackCursor), pop(contextFiberStackCursor));
		hostTransitionProviderCursor.current === fiber && (pop(hostTransitionProviderCursor), HostTransitionContext._currentValue = sharedNotPendingObject);
	}
	var prefix;
	var suffix;
	function describeBuiltInComponentFrame(name) {
		if (void 0 === prefix) try {
			throw Error();
		} catch (x) {
			var match = x.stack.trim().match(/\n( *(at )?)/);
			prefix = match && match[1] || "";
			suffix = -1 < x.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < x.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + prefix + name + suffix;
	}
	var reentry = !1;
	function describeNativeComponentFrame(fn, construct) {
		if (!fn || reentry) return "";
		reentry = !0;
		var previousPrepareStackTrace = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var RunInRootFrame = { DetermineComponentFrameRoot: function() {
				try {
					if (construct) {
						var Fake = function() {
							throw Error();
						};
						Object.defineProperty(Fake.prototype, "props", { set: function() {
							throw Error();
						} });
						if ("object" === typeof Reflect && Reflect.construct) {
							try {
								Reflect.construct(Fake, []);
							} catch (x) {
								var control = x;
							}
							Reflect.construct(fn, [], Fake);
						} else {
							try {
								Fake.call();
							} catch (x$1) {
								control = x$1;
							}
							Fake = !1;
							try {
								var prevProps = Object.getOwnPropertyDescriptor(fn.prototype, "props");
								Object.defineProperty(fn.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								});
								Fake = !0;
								new fn();
							} finally {
								Fake && (void 0 !== prevProps ? Object.defineProperty(fn.prototype, "props", prevProps) : delete fn.prototype.props);
							}
						}
					} else {
						try {
							throw Error();
						} catch (x$2) {
							control = x$2;
						}
						(Fake = fn()) && "function" === typeof Fake.catch && Fake.catch(function() {});
					}
				} catch (sample) {
					if (sample && control && "string" === typeof sample.stack) return [sample.stack, control.stack];
				}
				return [null, null];
			} };
			RunInRootFrame.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var namePropDescriptor = Object.getOwnPropertyDescriptor(RunInRootFrame.DetermineComponentFrameRoot, "name");
			namePropDescriptor && namePropDescriptor.configurable && Object.defineProperty(RunInRootFrame.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var _RunInRootFrame$Deter = RunInRootFrame.DetermineComponentFrameRoot(), sampleStack = _RunInRootFrame$Deter[0], controlStack = _RunInRootFrame$Deter[1];
			if (sampleStack && controlStack) {
				var sampleLines = sampleStack.split("\n"), controlLines = controlStack.split("\n");
				for (namePropDescriptor = RunInRootFrame = 0; RunInRootFrame < sampleLines.length && !sampleLines[RunInRootFrame].includes("DetermineComponentFrameRoot");) RunInRootFrame++;
				for (; namePropDescriptor < controlLines.length && !controlLines[namePropDescriptor].includes("DetermineComponentFrameRoot");) namePropDescriptor++;
				if (RunInRootFrame === sampleLines.length || namePropDescriptor === controlLines.length) for (RunInRootFrame = sampleLines.length - 1, namePropDescriptor = controlLines.length - 1; 1 <= RunInRootFrame && 0 <= namePropDescriptor && sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor];) namePropDescriptor--;
				for (; 1 <= RunInRootFrame && 0 <= namePropDescriptor; RunInRootFrame--, namePropDescriptor--) if (sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
					if (1 !== RunInRootFrame || 1 !== namePropDescriptor) do
						if (RunInRootFrame--, namePropDescriptor--, 0 > namePropDescriptor || sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
							var frame = "\n" + sampleLines[RunInRootFrame].replace(" at new ", " at ");
							fn.displayName && frame.includes("<anonymous>") && (frame = frame.replace("<anonymous>", fn.displayName));
							return frame;
						}
					while (1 <= RunInRootFrame && 0 <= namePropDescriptor);
					break;
				}
			}
		} finally {
			reentry = !1, Error.prepareStackTrace = previousPrepareStackTrace;
		}
		return (previousPrepareStackTrace = fn ? fn.displayName || fn.name : "") ? describeBuiltInComponentFrame(previousPrepareStackTrace) : "";
	}
	function describeFiber(fiber, childFiber) {
		switch (fiber.tag) {
			case 26:
			case 27:
			case 5: return describeBuiltInComponentFrame(fiber.type);
			case 16: return describeBuiltInComponentFrame("Lazy");
			case 13: return fiber.child !== childFiber && null !== childFiber ? describeBuiltInComponentFrame("Suspense Fallback") : describeBuiltInComponentFrame("Suspense");
			case 19: return describeBuiltInComponentFrame("SuspenseList");
			case 0:
			case 15: return describeNativeComponentFrame(fiber.type, !1);
			case 11: return describeNativeComponentFrame(fiber.type.render, !1);
			case 1: return describeNativeComponentFrame(fiber.type, !0);
			case 31: return describeBuiltInComponentFrame("Activity");
			case 30: return describeBuiltInComponentFrame("ViewTransition");
			default: return "";
		}
	}
	function getStackByFiberInDevAndProd(workInProgress) {
		try {
			var info = "", previous = null;
			do
				info += describeFiber(workInProgress, previous), previous = workInProgress, workInProgress = workInProgress.return;
			while (workInProgress);
			return info;
		} catch (x) {
			return "\nError generating stack: " + x.message + "\n" + x.stack;
		}
	}
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	var scheduleCallback$3 = Scheduler.unstable_scheduleCallback;
	var cancelCallback$1 = Scheduler.unstable_cancelCallback;
	var shouldYield = Scheduler.unstable_shouldYield;
	var requestPaint = Scheduler.unstable_requestPaint;
	var now = Scheduler.unstable_now;
	var getCurrentPriorityLevel = Scheduler.unstable_getCurrentPriorityLevel;
	var ImmediatePriority = Scheduler.unstable_ImmediatePriority;
	var UserBlockingPriority = Scheduler.unstable_UserBlockingPriority;
	var NormalPriority$1 = Scheduler.unstable_NormalPriority;
	var LowPriority = Scheduler.unstable_LowPriority;
	var IdlePriority = Scheduler.unstable_IdlePriority;
	var log$1 = Scheduler.log;
	var unstable_setDisableYieldValue = Scheduler.unstable_setDisableYieldValue;
	var rendererID = null;
	var injectedHook = null;
	function setIsStrictModeForDevtools(newIsStrictMode) {
		"function" === typeof log$1 && unstable_setDisableYieldValue(newIsStrictMode);
		if (injectedHook && "function" === typeof injectedHook.setStrictMode) try {
			injectedHook.setStrictMode(rendererID, newIsStrictMode);
		} catch (err) {}
	}
	var clz32 = Math.clz32 ? Math.clz32 : clz32Fallback;
	var log = Math.log;
	var LN2 = Math.LN2;
	function clz32Fallback(x) {
		x >>>= 0;
		return 0 === x ? 32 : 31 - (log(x) / LN2 | 0) | 0;
	}
	var nextTransitionUpdateLane = 256;
	var nextTransitionDeferredLane = 262144;
	var nextRetryLane = 4194304;
	function getHighestPriorityLanes(lanes) {
		var pendingSyncLanes = lanes & 42;
		if (0 !== pendingSyncLanes) return pendingSyncLanes;
		switch (lanes & -lanes) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return lanes & -lanes;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return lanes & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return lanes & 62914560;
			case 67108864: return 67108864;
			case 134217728: return 134217728;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 1073741824: return 0;
			default: return lanes;
		}
	}
	function getNextLanes(root, wipLanes, rootHasPendingCommit) {
		var pendingLanes = root.pendingLanes;
		if (0 === pendingLanes) return 0;
		var nextLanes = 0, suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes;
		root = root.warmLanes;
		var nonIdlePendingLanes = pendingLanes & 134217727;
		0 !== nonIdlePendingLanes ? (pendingLanes = nonIdlePendingLanes & ~suspendedLanes, 0 !== pendingLanes ? nextLanes = getHighestPriorityLanes(pendingLanes) : (pingedLanes &= nonIdlePendingLanes, 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = nonIdlePendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))))) : (nonIdlePendingLanes = pendingLanes & ~suspendedLanes, 0 !== nonIdlePendingLanes ? nextLanes = getHighestPriorityLanes(nonIdlePendingLanes) : 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = pendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))));
		return 0 === nextLanes ? 0 : 0 !== wipLanes && wipLanes !== nextLanes && 0 === (wipLanes & suspendedLanes) && (suspendedLanes = nextLanes & -nextLanes, rootHasPendingCommit = wipLanes & -wipLanes, suspendedLanes >= rootHasPendingCommit || 32 === suspendedLanes && 0 !== (rootHasPendingCommit & 4194048)) ? wipLanes : nextLanes;
	}
	function checkIfRootIsPrerendering(root, renderLanes) {
		return 0 === (root.pendingLanes & ~(root.suspendedLanes & ~root.pingedLanes) & renderLanes);
	}
	function getEntangledLanes(root, renderLanes) {
		0 !== (renderLanes & 8) && (renderLanes |= renderLanes & 32);
		var allEntangledLanes = root.entangledLanes;
		if (0 !== allEntangledLanes) for (root = root.entanglements, allEntangledLanes &= renderLanes; 0 < allEntangledLanes;) {
			var index$4 = 31 - clz32(allEntangledLanes), lane = 1 << index$4;
			renderLanes |= root[index$4];
			allEntangledLanes &= ~lane;
		}
		return renderLanes;
	}
	function computeExpirationTime(lane, currentTime) {
		switch (lane) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return currentTime + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return currentTime + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 134217728:
			case 268435456:
			case 536870912:
			case 1073741824: return -1;
			default: return -1;
		}
	}
	function claimNextRetryLane() {
		var lane = nextRetryLane;
		nextRetryLane <<= 1;
		0 === (nextRetryLane & 62914560) && (nextRetryLane = 4194304);
		return lane;
	}
	function createLaneMap(initial) {
		for (var laneMap = [], i = 0; 31 > i; i++) laneMap.push(initial);
		return laneMap;
	}
	function markRootUpdated$1(root, updateLane) {
		root.pendingLanes |= updateLane;
		268435456 !== updateLane && (root.suspendedLanes = 0, root.pingedLanes = 0, root.warmLanes = 0);
	}
	function markRootFinished(root, finishedLanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes) {
		var previouslyPendingLanes = root.pendingLanes;
		root.pendingLanes = remainingLanes;
		root.suspendedLanes = 0;
		root.pingedLanes = 0;
		root.warmLanes = 0;
		root.expiredLanes &= remainingLanes;
		root.entangledLanes &= remainingLanes;
		root.errorRecoveryDisabledLanes &= remainingLanes;
		root.shellSuspendCounter = 0;
		var entanglements = root.entanglements, expirationTimes = root.expirationTimes, hiddenUpdates = root.hiddenUpdates;
		for (remainingLanes = previouslyPendingLanes & ~remainingLanes; 0 < remainingLanes;) {
			var index$7 = 31 - clz32(remainingLanes), lane = 1 << index$7;
			entanglements[index$7] = 0;
			expirationTimes[index$7] = -1;
			var hiddenUpdatesForLane = hiddenUpdates[index$7];
			if (null !== hiddenUpdatesForLane) for (hiddenUpdates[index$7] = null, index$7 = 0; index$7 < hiddenUpdatesForLane.length; index$7++) {
				var update = hiddenUpdatesForLane[index$7];
				null !== update && (update.lane &= -536870913);
			}
			remainingLanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, 0);
		0 !== suspendedRetryLanes && 0 === updatedLanes && 0 !== root.tag && (root.suspendedLanes |= suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes));
	}
	function markSpawnedDeferredLane(root, spawnedLane, entangledLanes) {
		root.pendingLanes |= spawnedLane;
		root.suspendedLanes &= ~spawnedLane;
		var spawnedLaneIndex = 31 - clz32(spawnedLane);
		root.entangledLanes |= spawnedLane;
		root.entanglements[spawnedLaneIndex] = root.entanglements[spawnedLaneIndex] | 1073741824 | entangledLanes & 261930;
	}
	function markRootEntangled(root, entangledLanes) {
		var rootEntangledLanes = root.entangledLanes |= entangledLanes;
		for (root = root.entanglements; rootEntangledLanes;) {
			var index$8 = 31 - clz32(rootEntangledLanes), lane = 1 << index$8;
			lane & entangledLanes | root[index$8] & entangledLanes && (root[index$8] |= entangledLanes);
			rootEntangledLanes &= ~lane;
		}
	}
	function getBumpedLaneForHydration(root, renderLanes) {
		var renderLane = renderLanes & -renderLanes;
		renderLane = 0 !== (renderLane & 42) ? 1 : getBumpedLaneForHydrationByLane(renderLane);
		return 0 !== (renderLane & (root.suspendedLanes | renderLanes)) ? 0 : renderLane;
	}
	function getBumpedLaneForHydrationByLane(lane) {
		switch (lane) {
			case 2:
				lane = 1;
				break;
			case 8:
				lane = 4;
				break;
			case 32:
				lane = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				lane = 128;
				break;
			case 268435456:
				lane = 134217728;
				break;
			default: lane = 0;
		}
		return lane;
	}
	function lanesToEventPriority(lanes) {
		lanes &= -lanes;
		return 2 < lanes ? 8 < lanes ? 0 !== (lanes & 134217727) ? 32 : 268435456 : 8 : 2;
	}
	function resolveUpdatePriority() {
		var updatePriority = ReactDOMSharedInternals.p;
		if (0 !== updatePriority) return updatePriority;
		updatePriority = window.event;
		return void 0 === updatePriority ? 32 : getEventPriority(updatePriority.type);
	}
	function runWithPriority(priority, fn) {
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			return ReactDOMSharedInternals.p = priority, fn();
		} finally {
			ReactDOMSharedInternals.p = previousPriority;
		}
	}
	var randomKey = Math.random().toString(36).slice(2);
	var internalInstanceKey = "__reactFiber$" + randomKey;
	var internalPropsKey = "__reactProps$" + randomKey;
	var internalContainerInstanceKey = "__reactContainer$" + randomKey;
	var internalEventHandlersKey = "__reactEvents$" + randomKey;
	var internalEventHandlerListenersKey = "__reactListeners$" + randomKey;
	var internalEventHandlesSetKey = "__reactHandles$" + randomKey;
	var internalRootNodeResourcesKey = "__reactResources$" + randomKey;
	var internalHoistableMarker = "__reactMarker$" + randomKey;
	var internalLoadPendingKey = "__reactLoad$" + randomKey;
	function detachDeletedInstance(node) {
		delete node[internalInstanceKey];
		delete node[internalPropsKey];
		delete node[internalEventHandlerListenersKey];
		delete node[internalEventHandlesSetKey];
	}
	function getClosestInstanceFromNode(targetNode) {
		var targetInst;
		if (targetInst = targetNode[internalInstanceKey]) return targetInst;
		for (var parentNode = targetNode.parentNode; parentNode;) {
			if (targetInst = parentNode[internalContainerInstanceKey] || parentNode[internalInstanceKey]) {
				parentNode = targetInst.alternate;
				if (null !== targetInst.child || null !== parentNode && null !== parentNode.child) for (targetNode = getParentHydrationBoundary(targetNode); null !== targetNode;) {
					if (parentNode = targetNode[internalInstanceKey]) return parentNode;
					targetNode = getParentHydrationBoundary(targetNode);
				}
				return targetInst;
			}
			targetNode = parentNode;
			parentNode = targetNode.parentNode;
		}
		return null;
	}
	function getInstanceFromNode(node) {
		if (node = node[internalInstanceKey] || node[internalContainerInstanceKey]) {
			var tag = node.tag;
			if (5 === tag || 6 === tag || 13 === tag || 31 === tag || 26 === tag || 27 === tag || 3 === tag) return node;
		}
		return null;
	}
	function getNodeFromInstance(inst) {
		var tag = inst.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return inst.stateNode;
		throw Error(formatProdErrorMessage(33));
	}
	function getResourcesFromRoot(root) {
		var resources = root[internalRootNodeResourcesKey];
		resources || (resources = root[internalRootNodeResourcesKey] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		});
		return resources;
	}
	function markNodeAsHoistable(node) {
		node[internalHoistableMarker] = !0;
	}
	function clearPendingLoadOnNode(node) {
		node[internalLoadPendingKey] = void 0;
	}
	var allNativeEvents = /* @__PURE__ */ new Set();
	var registrationNameDependencies = {};
	function registerTwoPhaseEvent(registrationName, dependencies) {
		registerDirectEvent(registrationName, dependencies);
		registerDirectEvent(registrationName + "Capture", dependencies);
	}
	function registerDirectEvent(registrationName, dependencies) {
		registrationNameDependencies[registrationName] = dependencies;
		for (registrationName = 0; registrationName < dependencies.length; registrationName++) allNativeEvents.add(dependencies[registrationName]);
	}
	var VALID_ATTRIBUTE_NAME_REGEX = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
	var illegalAttributeNameCache = {};
	var validatedAttributeNameCache = {};
	function isAttributeNameSafe(attributeName) {
		if (hasOwnProperty.call(validatedAttributeNameCache, attributeName)) return !0;
		if (hasOwnProperty.call(illegalAttributeNameCache, attributeName)) return !1;
		if (VALID_ATTRIBUTE_NAME_REGEX.test(attributeName)) return validatedAttributeNameCache[attributeName] = !0;
		illegalAttributeNameCache[attributeName] = !0;
		return !1;
	}
	var viewTransitionMutationContext = !1;
	function pushMutationContext() {
		var prev = viewTransitionMutationContext;
		viewTransitionMutationContext = !1;
		return prev;
	}
	function setValueForAttribute(node, name, value) {
		if (isAttributeNameSafe(name)) if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
					node.removeAttribute(name);
					return;
				case "boolean":
					var prefix$10 = name.toLowerCase().slice(0, 5);
					if ("data-" !== prefix$10 && "aria-" !== prefix$10) {
						node.removeAttribute(name);
						return;
					}
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForKnownAttribute(node, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForNamespacedAttribute(node, namespace, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttributeNS(namespace, name, value);
		}
	}
	function getToStringValue(value) {
		switch (typeof value) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return value;
			case "object": return value;
			default: return "";
		}
	}
	function isCheckable(elem) {
		var type = elem.type;
		return (elem = elem.nodeName) && "input" === elem.toLowerCase() && ("checkbox" === type || "radio" === type);
	}
	function trackValueOnNode(node, valueField, currentValue) {
		var descriptor = Object.getOwnPropertyDescriptor(node.constructor.prototype, valueField);
		if (!node.hasOwnProperty(valueField) && "undefined" !== typeof descriptor && "function" === typeof descriptor.get && "function" === typeof descriptor.set) {
			var get = descriptor.get, set = descriptor.set;
			Object.defineProperty(node, valueField, {
				configurable: !0,
				get: function() {
					return get.call(this);
				},
				set: function(value) {
					currentValue = "" + value;
					set.call(this, value);
				}
			});
			Object.defineProperty(node, valueField, { enumerable: descriptor.enumerable });
			return {
				getValue: function() {
					return currentValue;
				},
				setValue: function(value) {
					currentValue = "" + value;
				},
				stopTracking: function() {
					node._valueTracker = null;
					delete node[valueField];
				}
			};
		}
	}
	function track(node) {
		if (!node._valueTracker) {
			var valueField = isCheckable(node) ? "checked" : "value";
			node._valueTracker = trackValueOnNode(node, valueField, "" + node[valueField]);
		}
	}
	function updateValueIfChanged(node) {
		if (!node) return !1;
		var tracker = node._valueTracker;
		if (!tracker) return !0;
		var lastValue = tracker.getValue();
		var value = "";
		node && (value = isCheckable(node) ? node.checked ? "true" : "false" : node.value);
		node = value;
		return node !== lastValue ? (tracker.setValue(node), !0) : !1;
	}
	var escapeSelectorAttributeValueInsideDoubleQuotesRegex = /[\n"\\]/g;
	function escapeSelectorAttributeValueInsideDoubleQuotes(value) {
		return value.replace(escapeSelectorAttributeValueInsideDoubleQuotesRegex, function(ch) {
			return "\\" + ch.charCodeAt(0).toString(16) + " ";
		});
	}
	function updateInput(element, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name) {
		element.name = "";
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type ? element.type = type : element.removeAttribute("type");
		if (null != value) if ("number" === type) {
			if (0 === value && "" === element.value || element.value != value) element.value = "" + getToStringValue(value);
		} else element.value !== "" + getToStringValue(value) && (element.value = "" + getToStringValue(value));
		else "submit" !== type && "reset" !== type || element.removeAttribute("value");
		null != value ? "number" === type && element.value == value ? setDefaultValue(element, getToStringValue(element.value)) : setDefaultValue(element, getToStringValue(value)) : null != defaultValue ? setDefaultValue(element, getToStringValue(defaultValue)) : null != lastDefaultValue && element.removeAttribute("value");
		null == checked && null != defaultChecked && (element.defaultChecked = !!defaultChecked);
		null != checked && (element.checked = checked && "function" !== typeof checked && "symbol" !== typeof checked);
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name ? element.name = "" + getToStringValue(name) : element.removeAttribute("name");
	}
	function initInput(element, value, defaultValue, checked, defaultChecked, type, name, isHydrating) {
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type && (element.type = type);
		if (null != value || null != defaultValue) {
			if (!("submit" !== type && "reset" !== type || void 0 !== value && null !== value)) {
				track(element);
				return;
			}
			defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
			value = null != value ? "" + getToStringValue(value) : defaultValue;
			isHydrating || value === element.value || (element.value = value);
			element.defaultValue = value;
		}
		checked = null != checked ? checked : defaultChecked;
		checked = "function" !== typeof checked && "symbol" !== typeof checked && !!checked;
		element.checked = isHydrating ? element.checked : !!checked;
		element.defaultChecked = !!checked;
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name && (element.name = name);
		track(element);
	}
	function setDefaultValue(node, value) {
		node.defaultValue !== "" + value && (node.defaultValue = "" + value);
	}
	function updateOptions(node, multiple, propValue, setDefaultSelected) {
		node = node.options;
		if (multiple) {
			multiple = {};
			for (var i = 0; i < propValue.length; i++) multiple["$" + propValue[i]] = !0;
			for (propValue = 0; propValue < node.length; propValue++) i = multiple.hasOwnProperty("$" + node[propValue].value), node[propValue].selected !== i && (node[propValue].selected = i), i && setDefaultSelected && (node[propValue].defaultSelected = !0);
		} else {
			propValue = "" + getToStringValue(propValue);
			multiple = null;
			for (i = 0; i < node.length; i++) {
				if (node[i].value === propValue) {
					node[i].selected = !0;
					setDefaultSelected && (node[i].defaultSelected = !0);
					return;
				}
				null !== multiple || node[i].disabled || (multiple = node[i]);
			}
			null !== multiple && (multiple.selected = !0);
		}
	}
	function updateTextarea(element, value, defaultValue) {
		if (null != value && (value = "" + getToStringValue(value), value !== element.value && (element.value = value), null == defaultValue)) {
			element.defaultValue !== value && (element.defaultValue = value);
			return;
		}
		element.defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
	}
	function initTextarea(element, value, defaultValue, children) {
		if (null == value) {
			if (null != children) {
				if (null != defaultValue) throw Error(formatProdErrorMessage(92));
				if (isArrayImpl(children)) {
					if (1 < children.length) throw Error(formatProdErrorMessage(93));
					children = children[0];
				}
				defaultValue = children;
			}
			defaultValue ??= "";
			value = defaultValue;
		}
		defaultValue = getToStringValue(value);
		element.defaultValue = defaultValue;
		children = element.textContent;
		children === defaultValue && "" !== children && null !== children && (element.value = children);
		track(element);
	}
	function setTextContent(node, text) {
		if (text) {
			var firstChild = node.firstChild;
			if (firstChild && firstChild === node.lastChild && 3 === firstChild.nodeType) {
				firstChild.nodeValue = text;
				return;
			}
		}
		node.textContent = text;
	}
	var unitlessNumbers = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function setValueForStyle(style, styleName, value) {
		var isCustomProperty = 0 === styleName.indexOf("--");
		null == value || "boolean" === typeof value || "" === value ? isCustomProperty ? style.setProperty(styleName, "") : "float" === styleName ? style.cssFloat = "" : style[styleName] = "" : isCustomProperty ? style.setProperty(styleName, value) : "number" !== typeof value || 0 === value || unitlessNumbers.has(styleName) ? "float" === styleName ? style.cssFloat = value : style[styleName] = ("" + value).trim() : style[styleName] = value + "px";
	}
	function setValueForStyles(node, styles, prevStyles) {
		if (null != styles && "object" !== typeof styles) throw Error(formatProdErrorMessage(62));
		node = node.style;
		if (null != prevStyles) {
			for (var styleName in prevStyles) !prevStyles.hasOwnProperty(styleName) || null != styles && styles.hasOwnProperty(styleName) || (0 === styleName.indexOf("--") ? node.setProperty(styleName, "") : "float" === styleName ? node.cssFloat = "" : node[styleName] = "", viewTransitionMutationContext = !0);
			for (var styleName$16 in styles) styleName = styles[styleName$16], styles.hasOwnProperty(styleName$16) && prevStyles[styleName$16] !== styleName && (setValueForStyle(node, styleName$16, styleName), viewTransitionMutationContext = !0);
		} else for (var styleName$17 in styles) styles.hasOwnProperty(styleName$17) && setValueForStyle(node, styleName$17, styles[styleName$17]);
	}
	function isCustomElement(tagName) {
		if (-1 === tagName.indexOf("-")) return !1;
		switch (tagName) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var aliases = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]);
	var isJavaScriptProtocol = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function sanitizeURL(url) {
		return isJavaScriptProtocol.test("" + url) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : url;
	}
	function noop$1() {}
	var currentReplayingEvent = null;
	function getEventTarget(nativeEvent) {
		nativeEvent = nativeEvent.target || nativeEvent.srcElement || window;
		nativeEvent.correspondingUseElement && (nativeEvent = nativeEvent.correspondingUseElement);
		return 3 === nativeEvent.nodeType ? nativeEvent.parentNode : nativeEvent;
	}
	var restoreTarget = null;
	var restoreQueue = null;
	function restoreStateOfTarget(target) {
		var internalInstance = getInstanceFromNode(target);
		if (internalInstance && (target = internalInstance.stateNode)) {
			var props = target[internalPropsKey] || null;
			a: switch (target = internalInstance.stateNode, internalInstance.type) {
				case "input":
					updateInput(target, props.value, props.defaultValue, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name);
					internalInstance = props.name;
					if ("radio" === props.type && null != internalInstance) {
						for (props = target; props.parentNode;) props = props.parentNode;
						props = props.querySelectorAll("input[name=\"" + escapeSelectorAttributeValueInsideDoubleQuotes("" + internalInstance) + "\"][type=\"radio\"]");
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) {
							var otherNode = props[internalInstance];
							if (otherNode !== target && otherNode.form === target.form) {
								var otherProps = otherNode[internalPropsKey] || null;
								if (!otherProps) throw Error(formatProdErrorMessage(90));
								updateInput(otherNode, otherProps.value, otherProps.defaultValue, otherProps.defaultValue, otherProps.checked, otherProps.defaultChecked, otherProps.type, otherProps.name);
							}
						}
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) otherNode = props[internalInstance], otherNode.form === target.form && updateValueIfChanged(otherNode);
					}
					break a;
				case "textarea":
					updateTextarea(target, props.value, props.defaultValue);
					break a;
				case "select": internalInstance = props.value, null != internalInstance && updateOptions(target, !!props.multiple, internalInstance, !1);
			}
		}
	}
	var isInsideEventHandler = !1;
	function batchedUpdates$1(fn, a, b) {
		if (isInsideEventHandler) return fn(a, b);
		isInsideEventHandler = !0;
		try {
			return fn(a);
		} finally {
			if (isInsideEventHandler = !1, null !== restoreTarget || null !== restoreQueue) {
				if (flushSyncWork$1(), restoreTarget && (a = restoreTarget, fn = restoreQueue, restoreQueue = restoreTarget = null, restoreStateOfTarget(a), fn)) for (a = 0; a < fn.length; a++) restoreStateOfTarget(fn[a]);
			}
		}
	}
	function getListener(inst, registrationName) {
		var stateNode = inst.stateNode;
		if (null === stateNode) return null;
		var props = stateNode[internalPropsKey] || null;
		if (null === props) return null;
		stateNode = props[registrationName];
		a: switch (registrationName) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(props = !props.disabled) || (inst = inst.type, props = !("button" === inst || "input" === inst || "select" === inst || "textarea" === inst));
				inst = !props;
				break a;
			default: inst = !1;
		}
		if (inst) return null;
		if (stateNode && "function" !== typeof stateNode) throw Error(formatProdErrorMessage(231, registrationName, typeof stateNode));
		return stateNode;
	}
	var canUseDOM = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement);
	var passiveBrowserEventsSupported = !1;
	if (canUseDOM) try {
		var options = {};
		Object.defineProperty(options, "passive", { get: function() {
			passiveBrowserEventsSupported = !0;
		} });
		window.addEventListener("test", options, options);
		window.removeEventListener("test", options, options);
	} catch (e) {
		passiveBrowserEventsSupported = !1;
	}
	var root = null;
	var startText = null;
	var fallbackText = null;
	function getData() {
		if (fallbackText) return fallbackText;
		var start, startValue = startText, startLength = startValue.length, end, endValue = "value" in root ? root.value : root.textContent, endLength = endValue.length;
		for (start = 0; start < startLength && startValue[start] === endValue[start]; start++);
		var minEnd = startLength - start;
		for (end = 1; end <= minEnd && startValue[startLength - end] === endValue[endLength - end]; end++);
		return fallbackText = endValue.slice(start, 1 < end ? 1 - end : void 0);
	}
	function getEventCharCode(nativeEvent) {
		var keyCode = nativeEvent.keyCode;
		"charCode" in nativeEvent ? (nativeEvent = nativeEvent.charCode, 0 === nativeEvent && 13 === keyCode && (nativeEvent = 13)) : nativeEvent = keyCode;
		10 === nativeEvent && (nativeEvent = 13);
		return 32 <= nativeEvent || 13 === nativeEvent ? nativeEvent : 0;
	}
	function functionThatReturnsTrue() {
		return !0;
	}
	function functionThatReturnsFalse() {
		return !1;
	}
	function createSyntheticEvent(Interface) {
		function SyntheticBaseEvent(reactName, reactEventType, targetInst, nativeEvent, nativeEventTarget) {
			this._reactName = reactName;
			this._targetInst = targetInst;
			this.type = reactEventType;
			this.nativeEvent = nativeEvent;
			this.target = nativeEventTarget;
			this.currentTarget = null;
			for (var propName in Interface) Interface.hasOwnProperty(propName) && (reactName = Interface[propName], this[propName] = reactName ? reactName(nativeEvent) : nativeEvent[propName]);
			this.isDefaultPrevented = (null != nativeEvent.defaultPrevented ? nativeEvent.defaultPrevented : !1 === nativeEvent.returnValue) ? functionThatReturnsTrue : functionThatReturnsFalse;
			this.isPropagationStopped = functionThatReturnsFalse;
			return this;
		}
		assign(SyntheticBaseEvent.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var event = this.nativeEvent;
				event && (event.preventDefault ? event.preventDefault() : "unknown" !== typeof event.returnValue && (event.returnValue = !1), this.isDefaultPrevented = functionThatReturnsTrue);
			},
			stopPropagation: function() {
				var event = this.nativeEvent;
				event && (event.stopPropagation ? event.stopPropagation() : "unknown" !== typeof event.cancelBubble && (event.cancelBubble = !0), this.isPropagationStopped = functionThatReturnsTrue);
			},
			persist: function() {},
			isPersistent: functionThatReturnsTrue
		});
		return SyntheticBaseEvent;
	}
	var EventInterface = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(event) {
			return event.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	};
	var SyntheticEvent = createSyntheticEvent(EventInterface);
	var UIEventInterface = assign({}, EventInterface, {
		view: 0,
		detail: 0
	});
	var SyntheticUIEvent = createSyntheticEvent(UIEventInterface);
	var lastMovementX;
	var lastMovementY;
	var lastMouseEvent;
	var MouseEventInterface = assign({}, UIEventInterface, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: getEventModifierState,
		button: 0,
		buttons: 0,
		relatedTarget: function(event) {
			return void 0 === event.relatedTarget ? event.fromElement === event.srcElement ? event.toElement : event.fromElement : event.relatedTarget;
		},
		movementX: function(event) {
			if ("movementX" in event) return event.movementX;
			event !== lastMouseEvent && (lastMouseEvent && "mousemove" === event.type ? (lastMovementX = event.screenX - lastMouseEvent.screenX, lastMovementY = event.screenY - lastMouseEvent.screenY) : lastMovementY = lastMovementX = 0, lastMouseEvent = event);
			return lastMovementX;
		},
		movementY: function(event) {
			return "movementY" in event ? event.movementY : lastMovementY;
		}
	});
	var SyntheticMouseEvent = createSyntheticEvent(MouseEventInterface);
	var SyntheticDragEvent = createSyntheticEvent(assign({}, MouseEventInterface, { dataTransfer: 0 }));
	var SyntheticFocusEvent = createSyntheticEvent(assign({}, UIEventInterface, { relatedTarget: 0 }));
	var SyntheticAnimationEvent = createSyntheticEvent(assign({}, EventInterface, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticClipboardEvent = createSyntheticEvent(assign({}, EventInterface, { clipboardData: function(event) {
		return "clipboardData" in event ? event.clipboardData : window.clipboardData;
	} }));
	var SyntheticCompositionEvent = createSyntheticEvent(assign({}, EventInterface, { data: 0 }));
	var normalizeKey = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	};
	var translateToKey = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	};
	var modifierKeyToProp = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function modifierStateGetter(keyArg) {
		var nativeEvent = this.nativeEvent;
		return nativeEvent.getModifierState ? nativeEvent.getModifierState(keyArg) : (keyArg = modifierKeyToProp[keyArg]) ? !!nativeEvent[keyArg] : !1;
	}
	function getEventModifierState() {
		return modifierStateGetter;
	}
	var SyntheticKeyboardEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		key: function(nativeEvent) {
			if (nativeEvent.key) {
				var key = normalizeKey[nativeEvent.key] || nativeEvent.key;
				if ("Unidentified" !== key) return key;
			}
			return "keypress" === nativeEvent.type ? (nativeEvent = getEventCharCode(nativeEvent), 13 === nativeEvent ? "Enter" : String.fromCharCode(nativeEvent)) : "keydown" === nativeEvent.type || "keyup" === nativeEvent.type ? translateToKey[nativeEvent.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: getEventModifierState,
		charCode: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : 0;
		},
		keyCode: function(event) {
			return "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		},
		which: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		}
	}));
	var SyntheticPointerEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	}));
	var SyntheticSubmitEvent = createSyntheticEvent(assign({}, EventInterface, { submitter: 0 }));
	var SyntheticTouchEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: getEventModifierState
	}));
	var SyntheticTransitionEvent = createSyntheticEvent(assign({}, EventInterface, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticWheelEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		deltaX: function(event) {
			return "deltaX" in event ? event.deltaX : "wheelDeltaX" in event ? -event.wheelDeltaX : 0;
		},
		deltaY: function(event) {
			return "deltaY" in event ? event.deltaY : "wheelDeltaY" in event ? -event.wheelDeltaY : "wheelDelta" in event ? -event.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	}));
	var SyntheticToggleEvent = createSyntheticEvent(assign({}, EventInterface, {
		newState: 0,
		oldState: 0,
		source: 0
	}));
	var END_KEYCODES = [
		9,
		13,
		27,
		32
	];
	var canUseCompositionEvent = canUseDOM && "CompositionEvent" in window;
	var documentMode = null;
	canUseDOM && "documentMode" in document && (documentMode = document.documentMode);
	var canUseTextInputEvent = canUseDOM && "TextEvent" in window && !documentMode;
	var useFallbackCompositionData = canUseDOM && (!canUseCompositionEvent || documentMode && 8 < documentMode && 11 >= documentMode);
	var SPACEBAR_CHAR = String.fromCharCode(32);
	var hasSpaceKeypress = !1;
	function isFallbackCompositionEnd(domEventName, nativeEvent) {
		switch (domEventName) {
			case "keyup": return -1 !== END_KEYCODES.indexOf(nativeEvent.keyCode);
			case "keydown": return 229 !== nativeEvent.keyCode;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function getDataFromCustomEvent(nativeEvent) {
		nativeEvent = nativeEvent.detail;
		return "object" === typeof nativeEvent && "data" in nativeEvent ? nativeEvent.data : null;
	}
	var isComposing = !1;
	function getNativeBeforeInputChars(domEventName, nativeEvent) {
		switch (domEventName) {
			case "compositionend": return getDataFromCustomEvent(nativeEvent);
			case "keypress":
				if (32 !== nativeEvent.which) return null;
				hasSpaceKeypress = !0;
				return SPACEBAR_CHAR;
			case "textInput": return domEventName = nativeEvent.data, domEventName === SPACEBAR_CHAR && hasSpaceKeypress ? null : domEventName;
			default: return null;
		}
	}
	function getFallbackBeforeInputChars(domEventName, nativeEvent) {
		if (isComposing) return "compositionend" === domEventName || !canUseCompositionEvent && isFallbackCompositionEnd(domEventName, nativeEvent) ? (domEventName = getData(), fallbackText = startText = root = null, isComposing = !1, domEventName) : null;
		switch (domEventName) {
			case "paste": return null;
			case "keypress":
				if (!(nativeEvent.ctrlKey || nativeEvent.altKey || nativeEvent.metaKey) || nativeEvent.ctrlKey && nativeEvent.altKey) {
					if (nativeEvent.char && 1 < nativeEvent.char.length) return nativeEvent.char;
					if (nativeEvent.which) return String.fromCharCode(nativeEvent.which);
				}
				return null;
			case "compositionend": return useFallbackCompositionData && "ko" !== nativeEvent.locale ? null : nativeEvent.data;
			default: return null;
		}
	}
	var supportedInputTypes = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function isTextInputElement(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return "input" === nodeName ? !!supportedInputTypes[elem.type] : "textarea" === nodeName ? !0 : !1;
	}
	function createAndAccumulateChangeEvent(dispatchQueue, inst, nativeEvent, target) {
		restoreTarget ? restoreQueue ? restoreQueue.push(target) : restoreQueue = [target] : restoreTarget = target;
		inst = accumulateTwoPhaseListeners(inst, "onChange");
		0 < inst.length && (nativeEvent = new SyntheticEvent("onChange", "change", null, nativeEvent, target), dispatchQueue.push({
			event: nativeEvent,
			listeners: inst
		}));
	}
	var activeElement$1 = null;
	var activeElementInst$1 = null;
	function runEventInBatch(dispatchQueue) {
		processDispatchQueue(dispatchQueue, 0);
	}
	function getInstIfValueChanged(targetInst) {
		if (updateValueIfChanged(getNodeFromInstance(targetInst))) return targetInst;
	}
	function getTargetInstForChangeEvent(domEventName, targetInst) {
		if ("change" === domEventName) return targetInst;
	}
	var isInputEventSupported = !1;
	if (canUseDOM) {
		var JSCompiler_inline_result$jscomp$318;
		if (canUseDOM) {
			var isSupported$jscomp$inline_474 = "oninput" in document;
			if (!isSupported$jscomp$inline_474) {
				var element$jscomp$inline_475 = document.createElement("div");
				element$jscomp$inline_475.setAttribute("oninput", "return;");
				isSupported$jscomp$inline_474 = "function" === typeof element$jscomp$inline_475.oninput;
			}
			JSCompiler_inline_result$jscomp$318 = isSupported$jscomp$inline_474;
		} else JSCompiler_inline_result$jscomp$318 = !1;
		isInputEventSupported = JSCompiler_inline_result$jscomp$318 && (!document.documentMode || 9 < document.documentMode);
	}
	function stopWatchingForValueChange() {
		activeElement$1 && (activeElement$1.detachEvent("onpropertychange", handlePropertyChange), activeElementInst$1 = activeElement$1 = null);
	}
	function handlePropertyChange(nativeEvent) {
		if ("value" === nativeEvent.propertyName && getInstIfValueChanged(activeElementInst$1)) {
			var dispatchQueue = [];
			createAndAccumulateChangeEvent(dispatchQueue, activeElementInst$1, nativeEvent, getEventTarget(nativeEvent));
			batchedUpdates$1(runEventInBatch, dispatchQueue);
		}
	}
	function handleEventsForInputEventPolyfill(domEventName, target, targetInst) {
		"focusin" === domEventName ? (stopWatchingForValueChange(), activeElement$1 = target, activeElementInst$1 = targetInst, activeElement$1.attachEvent("onpropertychange", handlePropertyChange)) : "focusout" === domEventName && stopWatchingForValueChange();
	}
	function getTargetInstForInputEventPolyfill(domEventName) {
		if ("selectionchange" === domEventName || "keyup" === domEventName || "keydown" === domEventName) return getInstIfValueChanged(activeElementInst$1);
	}
	function getTargetInstForClickEvent(domEventName, targetInst) {
		if ("click" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function getTargetInstForInputOrChangeEvent(domEventName, targetInst) {
		if ("input" === domEventName || "change" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function is(x, y) {
		return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
	}
	var objectIs = "function" === typeof Object.is ? Object.is : is;
	function shallowEqual(objA, objB) {
		if (objectIs(objA, objB)) return !0;
		if ("object" !== typeof objA || null === objA || "object" !== typeof objB || null === objB) return !1;
		var keysA = Object.keys(objA), keysB = Object.keys(objB);
		if (keysA.length !== keysB.length) return !1;
		for (keysB = 0; keysB < keysA.length; keysB++) {
			var currentKey = keysA[keysB];
			if (!hasOwnProperty.call(objB, currentKey) || !objectIs(objA[currentKey], objB[currentKey])) return !1;
		}
		return !0;
	}
	function getActiveElement(doc) {
		doc = doc || ("undefined" !== typeof document ? document : void 0);
		if ("undefined" === typeof doc) return null;
		try {
			return doc.activeElement || doc.body;
		} catch (e$20) {
			return doc.body;
		}
	}
	function getLeafNode(node) {
		for (; node && node.firstChild;) node = node.firstChild;
		return node;
	}
	function getNodeForCharacterOffset(root, offset) {
		var node = getLeafNode(root);
		root = 0;
		for (var nodeEnd; node;) {
			if (3 === node.nodeType) {
				nodeEnd = root + node.textContent.length;
				if (root <= offset && nodeEnd >= offset) return {
					node,
					offset: offset - root
				};
				root = nodeEnd;
			}
			a: {
				for (; node;) {
					if (node.nextSibling) {
						node = node.nextSibling;
						break a;
					}
					node = node.parentNode;
				}
				node = void 0;
			}
			node = getLeafNode(node);
		}
	}
	function containsNode(outerNode, innerNode) {
		return outerNode && innerNode ? outerNode === innerNode ? !0 : outerNode && 3 === outerNode.nodeType ? !1 : innerNode && 3 === innerNode.nodeType ? containsNode(outerNode, innerNode.parentNode) : "contains" in outerNode ? outerNode.contains(innerNode) : outerNode.compareDocumentPosition ? !!(outerNode.compareDocumentPosition(innerNode) & 16) : !1 : !1;
	}
	function getActiveElementDeep(containerInfo) {
		containerInfo = null != containerInfo && null != containerInfo.ownerDocument && null != containerInfo.ownerDocument.defaultView ? containerInfo.ownerDocument.defaultView : window;
		for (var element = getActiveElement(containerInfo.document); element instanceof containerInfo.HTMLIFrameElement;) {
			try {
				var JSCompiler_inline_result = "string" === typeof element.contentWindow.location.href;
			} catch (err) {
				JSCompiler_inline_result = !1;
			}
			if (JSCompiler_inline_result) containerInfo = element.contentWindow;
			else break;
			element = getActiveElement(containerInfo.document);
		}
		return element;
	}
	function hasSelectionCapabilities(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return nodeName && ("input" === nodeName && ("text" === elem.type || "search" === elem.type || "tel" === elem.type || "url" === elem.type || "password" === elem.type) || "textarea" === nodeName || "true" === elem.contentEditable);
	}
	var skipSelectionChangeEvent = canUseDOM && "documentMode" in document && 11 >= document.documentMode;
	var activeElement = null;
	var activeElementInst = null;
	var lastSelection = null;
	var mouseDown = !1;
	function constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget) {
		var doc = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget.document : 9 === nativeEventTarget.nodeType ? nativeEventTarget : nativeEventTarget.ownerDocument;
		mouseDown || null == activeElement || activeElement !== getActiveElement(doc) || (doc = activeElement, "selectionStart" in doc && hasSelectionCapabilities(doc) ? doc = {
			start: doc.selectionStart,
			end: doc.selectionEnd
		} : (doc = (doc.ownerDocument && doc.ownerDocument.defaultView || window).getSelection(), doc = {
			anchorNode: doc.anchorNode,
			anchorOffset: doc.anchorOffset,
			focusNode: doc.focusNode,
			focusOffset: doc.focusOffset
		}), lastSelection && shallowEqual(lastSelection, doc) || (lastSelection = doc, doc = accumulateTwoPhaseListeners(activeElementInst, "onSelect"), 0 < doc.length && (nativeEvent = new SyntheticEvent("onSelect", "select", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
			event: nativeEvent,
			listeners: doc
		}), nativeEvent.target = activeElement)));
	}
	function makePrefixMap(styleProp, eventName) {
		var prefixes = {};
		prefixes[styleProp.toLowerCase()] = eventName.toLowerCase();
		prefixes["Webkit" + styleProp] = "webkit" + eventName;
		prefixes["Moz" + styleProp] = "moz" + eventName;
		return prefixes;
	}
	var vendorPrefixes = {
		animationend: makePrefixMap("Animation", "AnimationEnd"),
		animationiteration: makePrefixMap("Animation", "AnimationIteration"),
		animationstart: makePrefixMap("Animation", "AnimationStart"),
		transitionrun: makePrefixMap("Transition", "TransitionRun"),
		transitionstart: makePrefixMap("Transition", "TransitionStart"),
		transitioncancel: makePrefixMap("Transition", "TransitionCancel"),
		transitionend: makePrefixMap("Transition", "TransitionEnd")
	};
	var prefixedEventNames = {};
	var style = {};
	canUseDOM && (style = document.createElement("div").style, "AnimationEvent" in window || (delete vendorPrefixes.animationend.animation, delete vendorPrefixes.animationiteration.animation, delete vendorPrefixes.animationstart.animation), "TransitionEvent" in window || delete vendorPrefixes.transitionend.transition);
	function getVendorPrefixedEventName(eventName) {
		if (prefixedEventNames[eventName]) return prefixedEventNames[eventName];
		if (!vendorPrefixes[eventName]) return eventName;
		var prefixMap = vendorPrefixes[eventName], styleProp;
		for (styleProp in prefixMap) if (prefixMap.hasOwnProperty(styleProp) && styleProp in style) return prefixedEventNames[eventName] = prefixMap[styleProp];
		return eventName;
	}
	var ANIMATION_END = getVendorPrefixedEventName("animationend");
	var ANIMATION_ITERATION = getVendorPrefixedEventName("animationiteration");
	var ANIMATION_START = getVendorPrefixedEventName("animationstart");
	var TRANSITION_RUN = getVendorPrefixedEventName("transitionrun");
	var TRANSITION_START = getVendorPrefixedEventName("transitionstart");
	var TRANSITION_CANCEL = getVendorPrefixedEventName("transitioncancel");
	var TRANSITION_END = getVendorPrefixedEventName("transitionend");
	var topLevelEventsToReactNames = /* @__PURE__ */ new Map();
	var simpleEventPluginEvents = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	simpleEventPluginEvents.push("scrollEnd");
	function registerSimpleEvent(domEventName, reactName) {
		topLevelEventsToReactNames.set(domEventName, reactName);
		registerTwoPhaseEvent(reactName, [domEventName]);
	}
	var globalClientIdCounter$1 = 0;
	function getViewTransitionName(props, instance) {
		if (null != props.name && "auto" !== props.name) return props.name;
		if (null !== instance.autoName) return instance.autoName;
		props = pendingEffectsRoot.identifierPrefix;
		var globalClientId = globalClientIdCounter$1++;
		props = "_" + props + "t_" + globalClientId.toString(32) + "_";
		return instance.autoName = props;
	}
	function getClassNameByType(classByType) {
		if (null == classByType || "string" === typeof classByType) return classByType;
		var className = null, activeTypes = pendingTransitionTypes;
		if (null !== activeTypes) for (var i = 0; i < activeTypes.length; i++) {
			var match = classByType[activeTypes[i]];
			if (null != match) {
				if ("none" === match) return "none";
				className = null == className ? match : className + (" " + match);
			}
		}
		return null == className ? classByType.default : className;
	}
	function getViewTransitionClassName(defaultClass, eventClass) {
		defaultClass = getClassNameByType(defaultClass);
		eventClass = getClassNameByType(eventClass);
		return null == eventClass ? "auto" === defaultClass ? null : defaultClass : "auto" === eventClass ? null : eventClass;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	var concurrentQueues = [];
	var concurrentQueuesIndex = 0;
	var concurrentlyUpdatedLanes = 0;
	function finishQueueingConcurrentUpdates() {
		for (var endIndex = concurrentQueuesIndex, i = concurrentlyUpdatedLanes = concurrentQueuesIndex = 0; i < endIndex;) {
			var fiber = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var queue = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var update = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var lane = concurrentQueues[i];
			concurrentQueues[i++] = null;
			if (null !== queue && null !== update) {
				var pending = queue.pending;
				null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
				queue.pending = update;
			}
			0 !== lane && markUpdateLaneFromFiberToRoot(fiber, update, lane);
		}
	}
	function enqueueUpdate$1(fiber, queue, update, lane) {
		concurrentQueues[concurrentQueuesIndex++] = fiber;
		concurrentQueues[concurrentQueuesIndex++] = queue;
		concurrentQueues[concurrentQueuesIndex++] = update;
		concurrentQueues[concurrentQueuesIndex++] = lane;
		concurrentlyUpdatedLanes |= lane;
		fiber.lanes |= lane;
		fiber = fiber.alternate;
		null !== fiber && (fiber.lanes |= lane);
	}
	function enqueueConcurrentHookUpdate(fiber, queue, update, lane) {
		enqueueUpdate$1(fiber, queue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function enqueueConcurrentRenderForLane(fiber, lane) {
		enqueueUpdate$1(fiber, null, null, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function markUpdateLaneFromFiberToRoot(sourceFiber, update, lane) {
		sourceFiber.lanes |= lane;
		var alternate = sourceFiber.alternate;
		null !== alternate && (alternate.lanes |= lane);
		for (var isHidden = !1, parent = sourceFiber.return; null !== parent;) parent.childLanes |= lane, alternate = parent.alternate, null !== alternate && (alternate.childLanes |= lane), 22 === parent.tag && (sourceFiber = parent.stateNode, null === sourceFiber || sourceFiber._visibility & 1 || (isHidden = !0)), sourceFiber = parent, parent = parent.return;
		return 3 === sourceFiber.tag ? (parent = sourceFiber.stateNode, isHidden && null !== update && (isHidden = 31 - clz32(lane), sourceFiber = parent.hiddenUpdates, alternate = sourceFiber[isHidden], null === alternate ? sourceFiber[isHidden] = [update] : alternate.push(update), update.lane = lane | 536870912), parent) : null;
	}
	function getRootForUpdatedFiber(sourceFiber) {
		if (50 < nestedUpdateCount) throw nestedUpdateCount = 0, rootWithNestedUpdates = null, Error(formatProdErrorMessage(185));
		for (var parent = sourceFiber.return; null !== parent;) sourceFiber = parent, parent = sourceFiber.return;
		return 3 === sourceFiber.tag ? sourceFiber.stateNode : null;
	}
	var emptyContextObject = {};
	function FiberNode(tag, pendingProps, key, mode) {
		this.tag = tag;
		this.key = key;
		this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
		this.index = 0;
		this.refCleanup = this.ref = null;
		this.pendingProps = pendingProps;
		this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
		this.mode = mode;
		this.subtreeFlags = this.flags = 0;
		this.deletions = null;
		this.childLanes = this.lanes = 0;
		this.alternate = null;
	}
	function createFiberImplClass(tag, pendingProps, key, mode) {
		return new FiberNode(tag, pendingProps, key, mode);
	}
	function shouldConstruct(Component) {
		Component = Component.prototype;
		return !(!Component || !Component.isReactComponent);
	}
	function createWorkInProgress(current, pendingProps) {
		var workInProgress = current.alternate;
		null === workInProgress ? (workInProgress = createFiberImplClass(current.tag, pendingProps, current.key, current.mode), workInProgress.elementType = current.elementType, workInProgress.type = current.type, workInProgress.stateNode = current.stateNode, workInProgress.alternate = current, current.alternate = workInProgress) : (workInProgress.pendingProps = pendingProps, workInProgress.type = current.type, workInProgress.flags = 0, workInProgress.subtreeFlags = 0, workInProgress.deletions = null);
		workInProgress.flags = current.flags & 1206910976;
		workInProgress.childLanes = current.childLanes;
		workInProgress.lanes = current.lanes;
		workInProgress.child = current.child;
		workInProgress.memoizedProps = current.memoizedProps;
		workInProgress.memoizedState = current.memoizedState;
		workInProgress.updateQueue = current.updateQueue;
		pendingProps = current.dependencies;
		workInProgress.dependencies = null === pendingProps ? null : {
			lanes: pendingProps.lanes,
			firstContext: pendingProps.firstContext
		};
		workInProgress.sibling = current.sibling;
		workInProgress.index = current.index;
		workInProgress.ref = current.ref;
		workInProgress.refCleanup = current.refCleanup;
		return workInProgress;
	}
	function resetWorkInProgress(workInProgress, renderLanes) {
		workInProgress.flags &= 1206910978;
		var current = workInProgress.alternate;
		null === current ? (workInProgress.childLanes = 0, workInProgress.lanes = renderLanes, workInProgress.child = null, workInProgress.subtreeFlags = 0, workInProgress.memoizedProps = null, workInProgress.memoizedState = null, workInProgress.updateQueue = null, workInProgress.dependencies = null, workInProgress.stateNode = null) : (workInProgress.childLanes = current.childLanes, workInProgress.lanes = current.lanes, workInProgress.child = current.child, workInProgress.subtreeFlags = 0, workInProgress.deletions = null, workInProgress.memoizedProps = current.memoizedProps, workInProgress.memoizedState = current.memoizedState, workInProgress.updateQueue = current.updateQueue, workInProgress.type = current.type, renderLanes = current.dependencies, workInProgress.dependencies = null === renderLanes ? null : {
			lanes: renderLanes.lanes,
			firstContext: renderLanes.firstContext
		});
		return workInProgress;
	}
	function createFiberFromTypeAndProps(type, key, pendingProps, owner, mode, lanes) {
		var fiberTag = 0;
		owner = type;
		if ("function" === typeof owner) shouldConstruct(owner) && (fiberTag = 1);
		else if ("string" === typeof owner) fiberTag = isHostHoistableType(type, pendingProps, contextStackCursor.current) ? 26 : "html" === type || "head" === type || "body" === type ? 27 : 5;
		else a: switch (owner) {
			case REACT_ACTIVITY_TYPE: return type = createFiberImplClass(31, pendingProps, key, mode), type.elementType = REACT_ACTIVITY_TYPE, type.lanes = lanes, type;
			case REACT_FRAGMENT_TYPE: return createFiberFromFragment(pendingProps.children, mode, lanes, key);
			case REACT_STRICT_MODE_TYPE:
				fiberTag = 8;
				mode |= 24;
				break;
			case REACT_PROFILER_TYPE: return type = createFiberImplClass(12, pendingProps, key, mode | 2), type.elementType = REACT_PROFILER_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_TYPE: return type = createFiberImplClass(13, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_LIST_TYPE: return type = createFiberImplClass(19, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_LIST_TYPE, type.lanes = lanes, type;
			case REACT_LEGACY_HIDDEN_TYPE:
			case REACT_VIEW_TRANSITION_TYPE: return type = mode | 32, type = createFiberImplClass(30, pendingProps, key, type), type.elementType = REACT_VIEW_TRANSITION_TYPE, type.lanes = lanes, type.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, type;
			default:
				if ("object" === typeof owner && null !== owner) switch (owner.$$typeof) {
					case REACT_CONTEXT_TYPE:
						fiberTag = 10;
						break a;
					case REACT_CONSUMER_TYPE:
						fiberTag = 9;
						break a;
					case REACT_FORWARD_REF_TYPE:
						fiberTag = 11;
						break a;
					case REACT_MEMO_TYPE:
						fiberTag = 14;
						break a;
					case REACT_LAZY_TYPE:
						fiberTag = 16;
						owner = null;
						break a;
				}
				fiberTag = 29;
				pendingProps = Error(formatProdErrorMessage(130, null === type ? "null" : typeof type, ""));
				owner = null;
		}
		key = createFiberImplClass(fiberTag, pendingProps, key, mode);
		key.elementType = type;
		key.type = owner;
		key.lanes = lanes;
		return key;
	}
	function createFiberFromFragment(elements, mode, lanes, key) {
		elements = createFiberImplClass(7, elements, key, mode);
		elements.lanes = lanes;
		return elements;
	}
	function createFiberFromText(content, mode, lanes) {
		content = createFiberImplClass(6, content, null, mode);
		content.lanes = lanes;
		return content;
	}
	function createFiberFromDehydratedFragment(dehydratedNode) {
		var fiber = createFiberImplClass(18, null, null, 0);
		fiber.stateNode = dehydratedNode;
		return fiber;
	}
	function createFiberFromPortal(portal, mode, lanes) {
		mode = createFiberImplClass(4, null !== portal.children ? portal.children : [], portal.key, mode);
		mode.lanes = lanes;
		mode.stateNode = {
			containerInfo: portal.containerInfo,
			pendingChildren: null,
			implementation: portal.implementation
		};
		return mode;
	}
	var CapturedStacks = /* @__PURE__ */ new WeakMap();
	function createCapturedValueAtFiber(value, source) {
		if ("object" === typeof value && null !== value) {
			var existing = CapturedStacks.get(value);
			if (void 0 !== existing) return existing;
			source = {
				value,
				source,
				stack: getStackByFiberInDevAndProd(source)
			};
			CapturedStacks.set(value, source);
			return source;
		}
		return {
			value,
			source,
			stack: getStackByFiberInDevAndProd(source)
		};
	}
	var forkStack = [];
	var forkStackIndex = 0;
	var treeForkProvider = null;
	var treeForkCount = 0;
	var idStack = [];
	var idStackIndex = 0;
	var treeContextProvider = null;
	var treeContextId = 1;
	var treeContextOverflow = "";
	function pushTreeFork(workInProgress, totalChildren) {
		forkStack[forkStackIndex++] = treeForkCount;
		forkStack[forkStackIndex++] = treeForkProvider;
		treeForkProvider = workInProgress;
		treeForkCount = totalChildren;
	}
	function pushTreeId(workInProgress, totalChildren, index) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextProvider = workInProgress;
		var baseIdWithLeadingBit = treeContextId;
		workInProgress = treeContextOverflow;
		var baseLength = 32 - clz32(baseIdWithLeadingBit) - 1;
		baseIdWithLeadingBit &= ~(1 << baseLength);
		index += 1;
		var length = 32 - clz32(totalChildren) + baseLength;
		if (30 < length) {
			var numberOfOverflowBits = baseLength - baseLength % 5;
			length = (baseIdWithLeadingBit & (1 << numberOfOverflowBits) - 1).toString(32);
			baseIdWithLeadingBit >>= numberOfOverflowBits;
			baseLength -= numberOfOverflowBits;
			treeContextId = 1 << 32 - clz32(totalChildren) + baseLength | index << baseLength | baseIdWithLeadingBit;
			treeContextOverflow = length + workInProgress;
		} else treeContextId = 1 << length | index << baseLength | baseIdWithLeadingBit, treeContextOverflow = workInProgress;
	}
	function pushMaterializedTreeId(workInProgress) {
		null !== workInProgress.return && (pushTreeFork(workInProgress, 1), pushTreeId(workInProgress, 1, 0));
	}
	function popTreeContext(workInProgress) {
		for (; workInProgress === treeForkProvider;) treeForkProvider = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null, treeForkCount = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null;
		for (; workInProgress === treeContextProvider;) treeContextProvider = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextOverflow = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextId = idStack[--idStackIndex], idStack[idStackIndex] = null;
	}
	function restoreSuspendedTreeContext(workInProgress, suspendedContext) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextId = suspendedContext.id;
		treeContextOverflow = suspendedContext.overflow;
		treeContextProvider = workInProgress;
	}
	var hydrationParentFiber = null;
	var nextHydratableInstance = null;
	var isHydrating = !1;
	var hydrationErrors = null;
	var rootOrSingletonContext = !1;
	var HydrationMismatchException = Error(formatProdErrorMessage(519));
	function throwOnHydrationMismatch(fiber) {
		queueHydrationError(createCapturedValueAtFiber(Error(formatProdErrorMessage(418, 1 < arguments.length && void 0 !== arguments[1] && arguments[1] ? "text" : "HTML", "")), fiber));
		throw HydrationMismatchException;
	}
	function prepareToHydrateHostInstance(fiber) {
		var instance = fiber.stateNode, type = fiber.type, props = fiber.memoizedProps;
		instance[internalInstanceKey] = fiber;
		instance[internalPropsKey] = props;
		switch (type) {
			case "dialog":
				listenToNonDelegatedEvent("cancel", instance);
				listenToNonDelegatedEvent("close", instance);
				break;
			case "iframe":
			case "object":
			case "embed":
				listenToNonDelegatedEvent("load", instance);
				break;
			case "video":
			case "audio":
				for (type = 0; type < mediaEventTypes.length; type++) listenToNonDelegatedEvent(mediaEventTypes[type], instance);
				break;
			case "source":
				listenToNonDelegatedEvent("error", instance);
				break;
			case "img":
			case "image":
			case "link":
				listenToNonDelegatedEvent("error", instance);
				listenToNonDelegatedEvent("load", instance);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", instance);
				break;
			case "input":
				listenToNonDelegatedEvent("invalid", instance);
				initInput(instance, props.value, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name, !0);
				break;
			case "select":
				listenToNonDelegatedEvent("invalid", instance);
				break;
			case "textarea": listenToNonDelegatedEvent("invalid", instance), initTextarea(instance, props.value, props.defaultValue, props.children);
		}
		type = props.children;
		"string" !== typeof type && "number" !== typeof type && "bigint" !== typeof type || instance.textContent === "" + type || !0 === props.suppressHydrationWarning || checkForUnmatchedText(instance.textContent, type) ? (null != props.popover && (listenToNonDelegatedEvent("beforetoggle", instance), listenToNonDelegatedEvent("toggle", instance)), null != props.onScroll && listenToNonDelegatedEvent("scroll", instance), null != props.onScrollEnd && listenToNonDelegatedEvent("scrollend", instance), null != props.onClick && (instance.onclick = noop$1), instance = !0) : instance = !1;
		instance || throwOnHydrationMismatch(fiber, !0);
	}
	function popToNextHostParent(fiber) {
		for (hydrationParentFiber = fiber.return; hydrationParentFiber;) switch (hydrationParentFiber.tag) {
			case 5:
			case 31:
			case 13:
				rootOrSingletonContext = !1;
				return;
			case 27:
			case 3:
				rootOrSingletonContext = !0;
				return;
			default: hydrationParentFiber = hydrationParentFiber.return;
		}
	}
	function popHydrationState(fiber) {
		if (fiber !== hydrationParentFiber) return !1;
		if (!isHydrating) return popToNextHostParent(fiber), isHydrating = !0, !1;
		var tag = fiber.tag, JSCompiler_temp;
		if (JSCompiler_temp = 3 !== tag && 27 !== tag) {
			if (JSCompiler_temp = 5 === tag) JSCompiler_temp = fiber.type, JSCompiler_temp = !("form" !== JSCompiler_temp && "button" !== JSCompiler_temp) || shouldSetTextContent(fiber.type, fiber.memoizedProps);
			JSCompiler_temp = !JSCompiler_temp;
		}
		JSCompiler_temp && nextHydratableInstance && throwOnHydrationMismatch(fiber);
		popToNextHostParent(fiber);
		if (13 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else if (31 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else 27 === tag ? (tag = nextHydratableInstance, isSingletonScope(fiber.type) ? (fiber = previousHydratableOnEnteringScopedSingleton, previousHydratableOnEnteringScopedSingleton = null, nextHydratableInstance = fiber) : nextHydratableInstance = tag) : nextHydratableInstance = hydrationParentFiber ? getNextHydratable(fiber.stateNode.nextSibling) : null;
		return !0;
	}
	function resetHydrationState() {
		nextHydratableInstance = hydrationParentFiber = null;
		isHydrating = !1;
	}
	function upgradeHydrationErrorsToRecoverable() {
		var queuedErrors = hydrationErrors;
		null !== queuedErrors && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = queuedErrors : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, queuedErrors), hydrationErrors = null);
		return queuedErrors;
	}
	function queueHydrationError(error) {
		null === hydrationErrors ? hydrationErrors = [error] : hydrationErrors.push(error);
	}
	var valueCursor = createCursor(null);
	var currentlyRenderingFiber$1 = null;
	var lastContextDependency = null;
	function pushProvider(providerFiber, context, nextValue) {
		push(valueCursor, context._currentValue);
		context._currentValue = nextValue;
	}
	function popProvider(context) {
		context._currentValue = valueCursor.current;
		pop(valueCursor);
	}
	function scheduleContextWorkOnParentPath(parent, renderLanes, propagationRoot) {
		for (; null !== parent;) {
			var alternate = parent.alternate;
			(parent.childLanes & renderLanes) !== renderLanes ? (parent.childLanes |= renderLanes, null !== alternate && (alternate.childLanes |= renderLanes)) : null !== alternate && (alternate.childLanes & renderLanes) !== renderLanes && (alternate.childLanes |= renderLanes);
			if (parent === propagationRoot) break;
			parent = parent.return;
		}
	}
	function propagateContextChanges(workInProgress, contexts, renderLanes, forcePropagateEntireTree) {
		var fiber = workInProgress.child;
		null !== fiber && (fiber.return = workInProgress);
		for (; null !== fiber;) {
			var list = fiber.dependencies;
			if (null !== list) {
				var nextFiber = fiber.child;
				list = list.firstContext;
				a: for (; null !== list;) {
					var dependency = list;
					list = fiber;
					for (var i = 0; i < contexts.length; i++) if (dependency.context === contexts[i]) {
						list.lanes |= renderLanes;
						dependency = list.alternate;
						null !== dependency && (dependency.lanes |= renderLanes);
						scheduleContextWorkOnParentPath(list.return, renderLanes, workInProgress);
						forcePropagateEntireTree || (nextFiber = null);
						break a;
					}
					list = dependency.next;
				}
			} else if (18 === fiber.tag) {
				nextFiber = fiber.return;
				if (null === nextFiber) throw Error(formatProdErrorMessage(341));
				nextFiber.lanes |= renderLanes;
				list = nextFiber.alternate;
				null !== list && (list.lanes |= renderLanes);
				scheduleContextWorkOnParentPath(nextFiber, renderLanes, workInProgress);
				nextFiber = null;
			} else 13 === fiber.tag && null !== fiber.memoizedState && null === fiber.memoizedState.dehydrated ? (fiber.lanes |= renderLanes, nextFiber = fiber.alternate, null !== nextFiber && (nextFiber.lanes |= renderLanes), scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress), nextFiber = fiber.child, nextFiber = null !== nextFiber ? nextFiber.sibling : null) : nextFiber = fiber.child;
			if (null !== nextFiber) nextFiber.return = fiber;
			else for (nextFiber = fiber; null !== nextFiber;) {
				if (nextFiber === workInProgress) {
					nextFiber = null;
					break;
				}
				fiber = nextFiber.sibling;
				if (null !== fiber) {
					fiber.return = nextFiber.return;
					nextFiber = fiber;
					break;
				}
				nextFiber = nextFiber.return;
			}
			fiber = nextFiber;
		}
	}
	function propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree) {
		current = null;
		for (var parent = workInProgress, isInsidePropagationBailout = !1; null !== parent;) {
			if (!isInsidePropagationBailout) {
				if (0 !== (parent.flags & 524288)) isInsidePropagationBailout = !0;
				else if (0 !== (parent.flags & 262144)) break;
			}
			if (10 === parent.tag) {
				var currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent = currentParent.memoizedProps;
				if (null !== currentParent) {
					var context = parent.type;
					objectIs(parent.pendingProps.value, currentParent.value) || (null !== current ? current.push(context) : current = [context]);
				}
			} else if (parent === hostTransitionProviderCursor.current) {
				currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent.memoizedState.memoizedState !== parent.memoizedState.memoizedState && (null !== current ? current.push(HostTransitionContext) : current = [HostTransitionContext]);
			}
			parent = parent.return;
		}
		null !== current && propagateContextChanges(workInProgress, current, renderLanes, forcePropagateEntireTree);
		workInProgress.flags |= 262144;
		return null !== current;
	}
	function checkIfContextChanged(currentDependencies) {
		for (currentDependencies = currentDependencies.firstContext; null !== currentDependencies;) {
			if (!objectIs(currentDependencies.context._currentValue, currentDependencies.memoizedValue)) return !0;
			currentDependencies = currentDependencies.next;
		}
		return !1;
	}
	function prepareToReadContext(workInProgress) {
		currentlyRenderingFiber$1 = workInProgress;
		lastContextDependency = null;
		workInProgress = workInProgress.dependencies;
		null !== workInProgress && (workInProgress.firstContext = null);
	}
	function readContext(context) {
		return readContextForConsumer(currentlyRenderingFiber$1, context);
	}
	function readContextDuringReconciliation(consumer, context) {
		null === currentlyRenderingFiber$1 && prepareToReadContext(consumer);
		return readContextForConsumer(consumer, context);
	}
	function readContextForConsumer(consumer, context) {
		var value = context._currentValue;
		context = {
			context,
			memoizedValue: value,
			next: null
		};
		if (null === lastContextDependency) {
			if (null === consumer) throw Error(formatProdErrorMessage(308));
			lastContextDependency = context;
			consumer.dependencies = {
				lanes: 0,
				firstContext: context
			};
			consumer.flags |= 524288;
		} else lastContextDependency = lastContextDependency.next = context;
		return value;
	}
	var AbortControllerLocal = "undefined" !== typeof AbortController ? AbortController : function() {
		var listeners = [], signal = this.signal = {
			aborted: !1,
			addEventListener: function(type, listener) {
				listeners.push(listener);
			}
		};
		this.abort = function() {
			signal.aborted = !0;
			listeners.forEach(function(listener) {
				return listener();
			});
		};
	};
	var scheduleCallback$2 = Scheduler.unstable_scheduleCallback;
	var NormalPriority = Scheduler.unstable_NormalPriority;
	var CacheContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function createCache() {
		return {
			controller: new AbortControllerLocal(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function releaseCache(cache) {
		cache.refCount--;
		0 === cache.refCount && scheduleCallback$2(NormalPriority, function() {
			cache.controller.abort();
		});
	}
	function queueTransitionTypes(root, transitionTypes) {
		if (0 !== (root.pendingLanes & 4194048)) {
			var queued = root.transitionTypes;
			null === queued && (queued = root.transitionTypes = []);
			for (root = 0; root < transitionTypes.length; root++) {
				var transitionType = transitionTypes[root];
				-1 === queued.indexOf(transitionType) && queued.push(transitionType);
			}
		}
	}
	var entangledTransitionTypes = null;
	function claimQueuedTransitionTypes(root) {
		var claimed = root.transitionTypes;
		root.transitionTypes = null;
		return claimed;
	}
	var currentEntangledListeners = null;
	var currentEntangledPendingCount = 0;
	var currentEntangledLane = 0;
	var currentEntangledActionThenable = null;
	function entangleAsyncAction(transition, thenable) {
		if (null === currentEntangledListeners) {
			var entangledListeners = currentEntangledListeners = [];
			currentEntangledPendingCount = 0;
			currentEntangledLane = requestTransitionLane();
			currentEntangledActionThenable = {
				status: "pending",
				value: void 0,
				then: function(resolve) {
					entangledListeners.push(resolve);
				}
			};
		}
		currentEntangledPendingCount++;
		thenable.then(pingEngtangledActionScope, pingEngtangledActionScope);
		return thenable;
	}
	function pingEngtangledActionScope() {
		if (0 === --currentEntangledPendingCount && (entangledTransitionTypes = null, null !== currentEntangledListeners)) {
			null !== currentEntangledActionThenable && (currentEntangledActionThenable.status = "fulfilled");
			var listeners = currentEntangledListeners;
			currentEntangledListeners = null;
			currentEntangledLane = 0;
			currentEntangledActionThenable = null;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])();
		}
	}
	function chainThenableValue(thenable, result) {
		var listeners = [], thenableWithOverride = {
			status: "pending",
			value: null,
			reason: null,
			then: function(resolve) {
				listeners.push(resolve);
			}
		};
		thenable.then(function() {
			thenableWithOverride.status = "fulfilled";
			thenableWithOverride.value = result;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])(result);
		}, function(error) {
			thenableWithOverride.status = "rejected";
			thenableWithOverride.reason = error;
			for (error = 0; error < listeners.length; error++) (0, listeners[error])(void 0);
		});
		return thenableWithOverride;
	}
	var prevOnStartTransitionFinish = ReactSharedInternals.S;
	ReactSharedInternals.S = function(transition, returnValue) {
		globalMostRecentTransitionTime = now();
		"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && entangleAsyncAction(transition, returnValue);
		if (null !== entangledTransitionTypes) for (var root$28 = firstScheduledRoot; null !== root$28;) queueTransitionTypes(root$28, entangledTransitionTypes), root$28 = root$28.next;
		root$28 = transition.types;
		if (null !== root$28) {
			for (var root$29 = firstScheduledRoot; null !== root$29;) queueTransitionTypes(root$29, root$28), root$29 = root$29.next;
			if (0 !== currentEntangledLane) {
				root$29 = entangledTransitionTypes;
				null === root$29 && (root$29 = entangledTransitionTypes = []);
				for (var i = 0; i < root$28.length; i++) {
					var transitionType = root$28[i];
					-1 === root$29.indexOf(transitionType) && root$29.push(transitionType);
				}
			}
		}
		null !== prevOnStartTransitionFinish && prevOnStartTransitionFinish(transition, returnValue);
	};
	var resumedCache = createCursor(null);
	function peekCacheFromPool() {
		var cacheResumedFromPreviousRender = resumedCache.current;
		return null !== cacheResumedFromPreviousRender ? cacheResumedFromPreviousRender : workInProgressRoot.pooledCache;
	}
	function pushTransition(offscreenWorkInProgress, prevCachePool) {
		null === prevCachePool ? push(resumedCache, resumedCache.current) : push(resumedCache, prevCachePool.pool);
	}
	function getSuspendedCache() {
		var cacheFromPool = peekCacheFromPool();
		return null === cacheFromPool ? null : {
			parent: CacheContext._currentValue,
			pool: cacheFromPool
		};
	}
	var SuspenseException = Error(formatProdErrorMessage(460));
	var SuspenseyCommitException = Error(formatProdErrorMessage(474));
	var SuspenseActionException = Error(formatProdErrorMessage(542));
	var noopSuspenseyCommitThenable = { then: function() {} };
	function isThenableResolved(thenable) {
		thenable = thenable.status;
		return "fulfilled" === thenable || "rejected" === thenable;
	}
	function trackUsedThenable(thenableState, thenable, index) {
		index = thenableState[index];
		void 0 === index ? thenableState.push(thenable) : index !== thenable && (thenable.then(noop$1, noop$1), thenable = index);
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected":
				thenableState = thenable.reason;
				checkIfUseWrappedInAsyncCatch(thenableState);
				if (void 0 === thenableState && !("reason" in thenable)) throw Error(formatProdErrorMessage(600));
				throw thenableState;
			default:
				if ("string" === typeof thenable.status) thenable.then(noop$1, noop$1);
				else {
					thenableState = workInProgressRoot;
					if (null !== thenableState && 100 < thenableState.shellSuspendCounter) throw Error(formatProdErrorMessage(482));
					thenableState = thenable;
					thenableState.status = "pending";
					thenableState.then(function(fulfilledValue) {
						if ("pending" === thenable.status) {
							var fulfilledThenable = thenable;
							fulfilledThenable.status = "fulfilled";
							fulfilledThenable.value = fulfilledValue;
						}
					}, function(error) {
						if ("pending" === thenable.status) {
							var rejectedThenable = thenable;
							rejectedThenable.status = "rejected";
							rejectedThenable.reason = error;
						}
					});
				}
				switch (thenable.status) {
					case "fulfilled": return thenable.value;
					case "rejected": throw thenableState = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState), thenableState;
				}
				suspendedThenable = thenable;
				throw SuspenseException;
		}
	}
	function resolveLazy(lazyType) {
		try {
			var init = lazyType._init;
			return init(lazyType._payload);
		} catch (x) {
			if (null !== x && "object" === typeof x && "function" === typeof x.then) throw suspendedThenable = x, SuspenseException;
			throw x;
		}
	}
	var suspendedThenable = null;
	function getSuspendedThenable() {
		if (null === suspendedThenable) throw Error(formatProdErrorMessage(459));
		var thenable = suspendedThenable;
		suspendedThenable = null;
		return thenable;
	}
	function checkIfUseWrappedInAsyncCatch(rejectedReason) {
		if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException) throw Error(formatProdErrorMessage(483));
	}
	var thenableState$1 = null;
	var thenableIndexCounter$1 = 0;
	function unwrapThenable(thenable) {
		var index = thenableIndexCounter$1;
		thenableIndexCounter$1 += 1;
		null === thenableState$1 && (thenableState$1 = []);
		return trackUsedThenable(thenableState$1, thenable, index);
	}
	function coerceRef(workInProgress, element) {
		element = element.props.ref;
		workInProgress.ref = void 0 !== element ? element : null;
	}
	function throwOnInvalidObjectTypeImpl(returnFiber, newChild) {
		if (newChild.$$typeof === REACT_LEGACY_ELEMENT_TYPE) throw Error(formatProdErrorMessage(525));
		returnFiber = Object.prototype.toString.call(newChild);
		throw Error(formatProdErrorMessage(31, "[object Object]" === returnFiber ? "object with keys {" + Object.keys(newChild).join(", ") + "}" : returnFiber));
	}
	function createChildReconciler(shouldTrackSideEffects) {
		function deleteChild(returnFiber, childToDelete) {
			if (shouldTrackSideEffects) {
				var deletions = returnFiber.deletions;
				null === deletions ? (returnFiber.deletions = [childToDelete], returnFiber.flags |= 16) : deletions.push(childToDelete);
			}
		}
		function deleteRemainingChildren(returnFiber, currentFirstChild) {
			if (!shouldTrackSideEffects) return null;
			for (; null !== currentFirstChild;) deleteChild(returnFiber, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return null;
		}
		function mapRemainingChildren(currentFirstChild) {
			for (var existingChildren = /* @__PURE__ */ new Map(); null !== currentFirstChild;) null === currentFirstChild.key ? existingChildren.set(currentFirstChild.index, currentFirstChild) : existingChildren.set(currentFirstChild.key, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return existingChildren;
		}
		function useFiber(fiber, pendingProps) {
			fiber = createWorkInProgress(fiber, pendingProps);
			fiber.index = 0;
			fiber.sibling = null;
			return fiber;
		}
		function placeChild(newFiber, lastPlacedIndex, newIndex) {
			newFiber.index = newIndex;
			if (!shouldTrackSideEffects) return newFiber.flags |= 1048576, lastPlacedIndex;
			newIndex = newFiber.alternate;
			if (null !== newIndex) return newIndex = newIndex.index, newIndex < lastPlacedIndex ? (newFiber.flags |= 2, lastPlacedIndex) : newIndex;
			newFiber.flags |= 134217730;
			return lastPlacedIndex;
		}
		function placeSingleChild(newFiber) {
			shouldTrackSideEffects && null === newFiber.alternate && (newFiber.flags |= 134217730);
			return newFiber;
		}
		function updateTextNode(returnFiber, current, textContent, lanes) {
			if (null === current || 6 !== current.tag) return current = createFiberFromText(textContent, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, textContent);
			current.return = returnFiber;
			return current;
		}
		function updateElement(returnFiber, current, element, lanes) {
			var elementType = element.type;
			if (elementType === REACT_FRAGMENT_TYPE) return returnFiber = updateFragment(returnFiber, current, element.props.children, lanes, element.key), coerceRef(returnFiber, element), returnFiber;
			if (null !== current && (current.elementType === elementType || "object" === typeof elementType && null !== elementType && elementType.$$typeof === REACT_LAZY_TYPE && resolveLazy(elementType) === current.type)) return current = useFiber(current, element.props), coerceRef(current, element), current.return = returnFiber, current;
			current = createFiberFromTypeAndProps(element.type, element.key, element.props, null, returnFiber.mode, lanes);
			coerceRef(current, element);
			current.return = returnFiber;
			return current;
		}
		function updatePortal(returnFiber, current, portal, lanes) {
			if (null === current || 4 !== current.tag || current.stateNode.containerInfo !== portal.containerInfo || current.stateNode.implementation !== portal.implementation) return current = createFiberFromPortal(portal, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, portal.children || []);
			current.return = returnFiber;
			return current;
		}
		function updateFragment(returnFiber, current, fragment, lanes, key) {
			if (null === current || 7 !== current.tag) return current = createFiberFromFragment(fragment, returnFiber.mode, lanes, key), current.return = returnFiber, current;
			current = useFiber(current, fragment);
			current.return = returnFiber;
			return current;
		}
		function createChild(returnFiber, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return newChild = createFiberFromText("" + newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, lanes;
					case REACT_PORTAL_TYPE: return newChild = createFiberFromPortal(newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), createChild(returnFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return newChild = createFiberFromFragment(newChild, returnFiber.mode, lanes, null), newChild.return = returnFiber, newChild;
				if ("function" === typeof newChild.then) return createChild(returnFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return createChild(returnFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateSlot(returnFiber, oldFiber, newChild, lanes) {
			var key = null !== oldFiber ? oldFiber.key : null;
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return null !== key ? null : updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return newChild.key === key ? updateElement(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_PORTAL_TYPE: return newChild.key === key ? updatePortal(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateSlot(returnFiber, oldFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return null !== key ? null : updateFragment(returnFiber, oldFiber, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateSlot(returnFiber, oldFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateSlot(returnFiber, oldFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return existingChildren = existingChildren.get(newIdx) || null, updateTextNode(returnFiber, existingChildren, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updateElement(returnFiber, existingChildren, newChild, lanes);
					case REACT_PORTAL_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updatePortal(returnFiber, existingChildren, newChild, lanes);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return existingChildren = existingChildren.get(newIdx) || null, updateFragment(returnFiber, existingChildren, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateFromMap(existingChildren, returnFiber, newIdx, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateFromMap(existingChildren, returnFiber, newIdx, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren, lanes) {
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null; null !== oldFiber && newIdx < newChildren.length; newIdx++) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx], lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (newIdx === newChildren.length) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; newIdx < newChildren.length; newIdx++) oldFiber = createChild(returnFiber, newChildren[newIdx], lanes), null !== oldFiber && (currentFirstChild = placeChild(oldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = oldFiber : previousNewFiber.sibling = oldFiber, previousNewFiber = oldFiber);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); newIdx < newChildren.length; newIdx++) nextOldFiber = updateFromMap(oldFiber, returnFiber, newIdx, newChildren[newIdx], lanes), null !== nextOldFiber && (shouldTrackSideEffects && (newFiber = nextOldFiber.alternate, null !== newFiber && oldFiber.delete(null === newFiber.key ? newIdx : newFiber.key)), currentFirstChild = placeChild(nextOldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = nextOldFiber : previousNewFiber.sibling = nextOldFiber, previousNewFiber = nextOldFiber);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildrenIterator(returnFiber, currentFirstChild, newChildren, lanes) {
			if (null == newChildren) throw Error(formatProdErrorMessage(151));
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null, step = newChildren.next(); null !== oldFiber && !step.done; newIdx++, step = newChildren.next()) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (step.done) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; !step.done; newIdx++, step = newChildren.next()) step = createChild(returnFiber, step.value, lanes), null !== step && (currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); !step.done; newIdx++, step = newChildren.next()) step = updateFromMap(oldFiber, returnFiber, newIdx, step.value, lanes), null !== step && (shouldTrackSideEffects && (nextOldFiber = step.alternate, null !== nextOldFiber && oldFiber.delete(null === nextOldFiber.key ? newIdx : nextOldFiber.key)), currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes) {
			"object" === typeof newChild && null !== newChild && newChild.type === REACT_FRAGMENT_TYPE && null === newChild.key && void 0 === newChild.props.ref && (newChild = newChild.props.children);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE:
						a: {
							for (var key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) {
									key = newChild.type;
									if (key === REACT_FRAGMENT_TYPE) {
										if (7 === currentFirstChild.tag) {
											deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
											lanes = useFiber(currentFirstChild, newChild.props.children);
											coerceRef(lanes, newChild);
											lanes.return = returnFiber;
											returnFiber = lanes;
											break a;
										}
									} else if (currentFirstChild.elementType === key || "object" === typeof key && null !== key && key.$$typeof === REACT_LAZY_TYPE && resolveLazy(key) === currentFirstChild.type) {
										deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
										lanes = useFiber(currentFirstChild, newChild.props);
										coerceRef(lanes, newChild);
										lanes.return = returnFiber;
										returnFiber = lanes;
										break a;
									}
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								} else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							newChild.type === REACT_FRAGMENT_TYPE ? (lanes = createFiberFromFragment(newChild.props.children, returnFiber.mode, lanes, newChild.key), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes) : (lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes);
						}
						return placeSingleChild(returnFiber);
					case REACT_PORTAL_TYPE:
						a: {
							for (key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) if (4 === currentFirstChild.tag && currentFirstChild.stateNode.containerInfo === newChild.containerInfo && currentFirstChild.stateNode.implementation === newChild.implementation) {
									deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
									lanes = useFiber(currentFirstChild, newChild.children || []);
									lanes.return = returnFiber;
									returnFiber = lanes;
									break a;
								} else {
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								}
								else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							lanes = createFiberFromPortal(newChild, returnFiber.mode, lanes);
							lanes.return = returnFiber;
							returnFiber = lanes;
						}
						return placeSingleChild(returnFiber);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				}
				if (isArrayImpl(newChild)) return reconcileChildrenArray(returnFiber, currentFirstChild, newChild, lanes);
				if (getIteratorFn(newChild)) {
					key = getIteratorFn(newChild);
					if ("function" !== typeof key) throw Error(formatProdErrorMessage(150));
					newChild = key.call(newChild);
					return reconcileChildrenIterator(returnFiber, currentFirstChild, newChild, lanes);
				}
				if ("function" === typeof newChild.then) return reconcileChildFibersImpl(returnFiber, currentFirstChild, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return reconcileChildFibersImpl(returnFiber, currentFirstChild, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return "string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild ? (newChild = "" + newChild, null !== currentFirstChild && 6 === currentFirstChild.tag ? (deleteRemainingChildren(returnFiber, currentFirstChild.sibling), lanes = useFiber(currentFirstChild, newChild), lanes.return = returnFiber, returnFiber = lanes) : (deleteRemainingChildren(returnFiber, currentFirstChild), lanes = createFiberFromText(newChild, returnFiber.mode, lanes), lanes.return = returnFiber, returnFiber = lanes), placeSingleChild(returnFiber)) : deleteRemainingChildren(returnFiber, currentFirstChild);
		}
		return function(returnFiber, currentFirstChild, newChild, lanes) {
			try {
				thenableIndexCounter$1 = 0;
				var firstChildFiber = reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				thenableState$1 = null;
				return firstChildFiber;
			} catch (x) {
				if (x === SuspenseException || x === SuspenseActionException) throw x;
				var fiber = createFiberImplClass(29, x, null, returnFiber.mode);
				fiber.lanes = lanes;
				fiber.return = returnFiber;
				return fiber;
			}
		};
	}
	var reconcileChildFibers = createChildReconciler(!0);
	var mountChildFibers = createChildReconciler(!1);
	var hasForceUpdate = !1;
	function initializeUpdateQueue(fiber) {
		fiber.updateQueue = {
			baseState: fiber.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function cloneUpdateQueue(current, workInProgress) {
		current = current.updateQueue;
		workInProgress.updateQueue === current && (workInProgress.updateQueue = {
			baseState: current.baseState,
			firstBaseUpdate: current.firstBaseUpdate,
			lastBaseUpdate: current.lastBaseUpdate,
			shared: current.shared,
			callbacks: null
		});
	}
	function createUpdate(lane) {
		return {
			lane,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function enqueueUpdate(fiber, update, lane) {
		var updateQueue = fiber.updateQueue;
		if (null === updateQueue) return null;
		updateQueue = updateQueue.shared;
		if (0 !== (executionContext & 2)) {
			var pending = updateQueue.pending;
			null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
			updateQueue.pending = update;
			update = getRootForUpdatedFiber(fiber);
			markUpdateLaneFromFiberToRoot(fiber, null, lane);
			return update;
		}
		enqueueUpdate$1(fiber, updateQueue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function entangleTransitions(root, fiber, lane) {
		fiber = fiber.updateQueue;
		if (null !== fiber && (fiber = fiber.shared, 0 !== (lane & 4194048))) {
			var queueLanes = fiber.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			fiber.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	function enqueueCapturedUpdate(workInProgress, capturedUpdate) {
		var queue = workInProgress.updateQueue, current = workInProgress.alternate;
		if (null !== current && (current = current.updateQueue, queue === current)) {
			var newFirst = null, newLast = null;
			queue = queue.firstBaseUpdate;
			if (null !== queue) {
				do {
					var clone = {
						lane: queue.lane,
						tag: queue.tag,
						payload: queue.payload,
						callback: null,
						next: null
					};
					null === newLast ? newFirst = newLast = clone : newLast = newLast.next = clone;
					queue = queue.next;
				} while (null !== queue);
				null === newLast ? newFirst = newLast = capturedUpdate : newLast = newLast.next = capturedUpdate;
			} else newFirst = newLast = capturedUpdate;
			queue = {
				baseState: current.baseState,
				firstBaseUpdate: newFirst,
				lastBaseUpdate: newLast,
				shared: current.shared,
				callbacks: current.callbacks
			};
			workInProgress.updateQueue = queue;
			return;
		}
		workInProgress = queue.lastBaseUpdate;
		null === workInProgress ? queue.firstBaseUpdate = capturedUpdate : workInProgress.next = capturedUpdate;
		queue.lastBaseUpdate = capturedUpdate;
	}
	var didReadFromEntangledAsyncAction = !1;
	function suspendIfUpdateReadFromEntangledAsyncAction() {
		if (didReadFromEntangledAsyncAction) {
			var entangledActionThenable = currentEntangledActionThenable;
			if (null !== entangledActionThenable) throw entangledActionThenable;
		}
	}
	function processUpdateQueue(workInProgress$jscomp$0, props, instance$jscomp$0, renderLanes) {
		didReadFromEntangledAsyncAction = !1;
		var queue = workInProgress$jscomp$0.updateQueue;
		hasForceUpdate = !1;
		var firstBaseUpdate = queue.firstBaseUpdate, lastBaseUpdate = queue.lastBaseUpdate, pendingQueue = queue.shared.pending;
		if (null !== pendingQueue) {
			queue.shared.pending = null;
			var lastPendingUpdate = pendingQueue, firstPendingUpdate = lastPendingUpdate.next;
			lastPendingUpdate.next = null;
			null === lastBaseUpdate ? firstBaseUpdate = firstPendingUpdate : lastBaseUpdate.next = firstPendingUpdate;
			lastBaseUpdate = lastPendingUpdate;
			var current = workInProgress$jscomp$0.alternate;
			null !== current && (current = current.updateQueue, pendingQueue = current.lastBaseUpdate, pendingQueue !== lastBaseUpdate && (null === pendingQueue ? current.firstBaseUpdate = firstPendingUpdate : pendingQueue.next = firstPendingUpdate, current.lastBaseUpdate = lastPendingUpdate));
		}
		if (null !== firstBaseUpdate) {
			var newState = queue.baseState;
			lastBaseUpdate = 0;
			current = firstPendingUpdate = lastPendingUpdate = null;
			pendingQueue = firstBaseUpdate;
			do {
				var updateLane = pendingQueue.lane & -536870913, isHiddenUpdate = updateLane !== pendingQueue.lane;
				if (isHiddenUpdate ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					0 !== updateLane && updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction = !0);
					null !== current && (current = current.next = {
						lane: 0,
						tag: pendingQueue.tag,
						payload: pendingQueue.payload,
						callback: null,
						next: null
					});
					a: {
						var workInProgress = workInProgress$jscomp$0, update = pendingQueue;
						updateLane = props;
						var instance = instance$jscomp$0;
						switch (update.tag) {
							case 1:
								workInProgress = update.payload;
								if ("function" === typeof workInProgress) {
									newState = workInProgress.call(instance, newState, updateLane);
									break a;
								}
								newState = workInProgress;
								break a;
							case 3: workInProgress.flags = workInProgress.flags & -65537 | 128;
							case 0:
								workInProgress = update.payload;
								updateLane = "function" === typeof workInProgress ? workInProgress.call(instance, newState, updateLane) : workInProgress;
								if (null === updateLane || void 0 === updateLane) break a;
								newState = assign({}, newState, updateLane);
								break a;
							case 2: hasForceUpdate = !0;
						}
					}
					updateLane = pendingQueue.callback;
					null !== updateLane && (workInProgress$jscomp$0.flags |= 64, isHiddenUpdate && (workInProgress$jscomp$0.flags |= 8192), isHiddenUpdate = queue.callbacks, null === isHiddenUpdate ? queue.callbacks = [updateLane] : isHiddenUpdate.push(updateLane));
				} else isHiddenUpdate = {
					lane: updateLane,
					tag: pendingQueue.tag,
					payload: pendingQueue.payload,
					callback: pendingQueue.callback,
					next: null
				}, null === current ? (firstPendingUpdate = current = isHiddenUpdate, lastPendingUpdate = newState) : current = current.next = isHiddenUpdate, lastBaseUpdate |= updateLane;
				pendingQueue = pendingQueue.next;
				if (null === pendingQueue) if (pendingQueue = queue.shared.pending, null === pendingQueue) break;
				else isHiddenUpdate = pendingQueue, pendingQueue = isHiddenUpdate.next, isHiddenUpdate.next = null, queue.lastBaseUpdate = isHiddenUpdate, queue.shared.pending = null;
			} while (1);
			null === current && (lastPendingUpdate = newState);
			queue.baseState = lastPendingUpdate;
			queue.firstBaseUpdate = firstPendingUpdate;
			queue.lastBaseUpdate = current;
			null === firstBaseUpdate && (queue.shared.lanes = 0);
			workInProgressRootSkippedLanes |= lastBaseUpdate;
			workInProgress$jscomp$0.lanes = lastBaseUpdate;
			workInProgress$jscomp$0.memoizedState = newState;
		}
	}
	function callCallback(callback, context) {
		if ("function" !== typeof callback) throw Error(formatProdErrorMessage(191, callback));
		callback.call(context);
	}
	function commitCallbacks(updateQueue, context) {
		var callbacks = updateQueue.callbacks;
		if (null !== callbacks) for (updateQueue.callbacks = null, updateQueue = 0; updateQueue < callbacks.length; updateQueue++) callCallback(callbacks[updateQueue], context);
	}
	var currentTreeHiddenStackCursor = createCursor(null);
	var prevEntangledRenderLanesCursor = createCursor(0);
	function pushHiddenContext(fiber, context) {
		fiber = entangledRenderLanes;
		push(prevEntangledRenderLanesCursor, fiber);
		push(currentTreeHiddenStackCursor, context);
		entangledRenderLanes = fiber | context.baseLanes;
	}
	function reuseHiddenContextOnStack() {
		push(prevEntangledRenderLanesCursor, entangledRenderLanes);
		push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current);
	}
	function popHiddenContext() {
		entangledRenderLanes = prevEntangledRenderLanesCursor.current;
		pop(currentTreeHiddenStackCursor);
		pop(prevEntangledRenderLanesCursor);
	}
	var suspenseHandlerStackCursor = createCursor(null);
	var shellBoundary = null;
	function pushPrimaryTreeSuspenseHandler(handler) {
		var current = handler.alternate;
		push(suspenseStackCursor, suspenseStackCursor.current & 1);
		push(suspenseHandlerStackCursor, handler);
		null === shellBoundary && (null === current || null !== currentTreeHiddenStackCursor.current ? shellBoundary = handler : null !== current.memoizedState && (shellBoundary = handler));
	}
	function pushDehydratedActivitySuspenseHandler(fiber) {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, fiber);
		null === shellBoundary && (shellBoundary = fiber);
	}
	function pushOffscreenSuspenseHandler(fiber) {
		22 === fiber.tag ? (push(suspenseStackCursor, suspenseStackCursor.current), push(suspenseHandlerStackCursor, fiber), null === shellBoundary && (shellBoundary = fiber)) : reuseSuspenseHandlerOnStack();
	}
	function reuseSuspenseHandlerOnStack() {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
	}
	function popSuspenseHandler(fiber) {
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
		pop(suspenseStackCursor);
	}
	var suspenseStackCursor = createCursor(0);
	function pushSuspenseListContext(fiber, newContext) {
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
		push(suspenseStackCursor, newContext);
	}
	function popSuspenseListContext(fiber) {
		pop(suspenseStackCursor);
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
	}
	function findFirstSuspended(row) {
		for (var node = row; null !== node;) {
			if (13 === node.tag) {
				var state = node.memoizedState;
				if (null !== state && (state = state.dehydrated, null === state || isSuspenseInstancePending(state) || isSuspenseInstanceFallback(state))) return node;
			} else if (19 === node.tag && "independent" !== node.memoizedProps.revealOrder) {
				if (0 !== (node.flags & 128)) return node;
			} else if (null !== node.child) {
				node.child.return = node;
				node = node.child;
				continue;
			}
			if (node === row) break;
			for (; null === node.sibling;) {
				if (null === node.return || node.return === row) return null;
				node = node.return;
			}
			node.sibling.return = node.return;
			node = node.sibling;
		}
		return null;
	}
	var renderLanes = 0;
	var currentlyRenderingFiber = null;
	var currentHook = null;
	var workInProgressHook = null;
	var didScheduleRenderPhaseUpdate = !1;
	var didScheduleRenderPhaseUpdateDuringThisPass = !1;
	var shouldDoubleInvokeUserFnsInHooksDEV = !1;
	var localIdCounter = 0;
	var thenableIndexCounter = 0;
	var thenableState = null;
	var globalClientIdCounter = 0;
	function throwInvalidHookError() {
		throw Error(formatProdErrorMessage(321));
	}
	function areHookInputsEqual(nextDeps, prevDeps) {
		if (null === prevDeps) return !1;
		for (var i = 0; i < prevDeps.length && i < nextDeps.length; i++) if (!objectIs(nextDeps[i], prevDeps[i])) return !1;
		return !0;
	}
	function renderWithHooks(current, workInProgress, Component, props, secondArg, nextRenderLanes) {
		renderLanes = nextRenderLanes;
		currentlyRenderingFiber = workInProgress;
		workInProgress.memoizedState = null;
		workInProgress.updateQueue = null;
		workInProgress.lanes = 0;
		ReactSharedInternals.H = null === current || null === current.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		nextRenderLanes = Component(props, secondArg);
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		didScheduleRenderPhaseUpdateDuringThisPass && (nextRenderLanes = renderWithHooksAgain(workInProgress, Component, props, secondArg));
		finishRenderingHooks(current);
		return nextRenderLanes;
	}
	function finishRenderingHooks(current) {
		ReactSharedInternals.H = ContextOnlyDispatcher;
		var didRenderTooFewHooks = null !== currentHook && null !== currentHook.next;
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdate = !1;
		thenableIndexCounter = 0;
		thenableState = null;
		if (didRenderTooFewHooks) throw Error(formatProdErrorMessage(300));
		null === current || didReceiveUpdate || (current = current.dependencies, null !== current && checkIfContextChanged(current) && (didReceiveUpdate = !0));
	}
	function renderWithHooksAgain(workInProgress, Component, props, secondArg) {
		currentlyRenderingFiber = workInProgress;
		var numberOfReRenders = 0;
		do {
			didScheduleRenderPhaseUpdateDuringThisPass && (thenableState = null);
			thenableIndexCounter = 0;
			didScheduleRenderPhaseUpdateDuringThisPass = !1;
			if (25 <= numberOfReRenders) throw Error(formatProdErrorMessage(301));
			numberOfReRenders += 1;
			workInProgressHook = currentHook = null;
			if (null != workInProgress.updateQueue) {
				var children = workInProgress.updateQueue;
				children.lastEffect = null;
				children.events = null;
				children.stores = null;
				null != children.memoCache && (children.memoCache.index = 0);
			}
			ReactSharedInternals.H = HooksDispatcherOnRerender;
			children = Component(props, secondArg);
		} while (didScheduleRenderPhaseUpdateDuringThisPass);
		return children;
	}
	function TransitionAwareHostComponent() {
		var dispatcher = ReactSharedInternals.H, maybeThenable = dispatcher.useState()[0];
		maybeThenable = "function" === typeof maybeThenable.then ? useThenable(maybeThenable) : maybeThenable;
		dispatcher = dispatcher.useState()[0];
		(null !== currentHook ? currentHook.memoizedState : null) !== dispatcher && (currentlyRenderingFiber.flags |= 1024);
		return maybeThenable;
	}
	function checkDidRenderIdHook() {
		var didRenderIdHook = 0 !== localIdCounter;
		localIdCounter = 0;
		return didRenderIdHook;
	}
	function bailoutHooks(current, workInProgress, lanes) {
		workInProgress.updateQueue = current.updateQueue;
		workInProgress.flags &= -2053;
		current.lanes &= ~lanes;
	}
	function resetHooksOnUnwind(workInProgress) {
		if (didScheduleRenderPhaseUpdate) {
			for (workInProgress = workInProgress.memoizedState; null !== workInProgress;) {
				var queue = workInProgress.queue;
				null !== queue && (queue.pending = null);
				workInProgress = workInProgress.next;
			}
			didScheduleRenderPhaseUpdate = !1;
		}
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdateDuringThisPass = !1;
		thenableIndexCounter = localIdCounter = 0;
		thenableState = null;
	}
	function mountWorkInProgressHook() {
		var hook = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = hook : workInProgressHook = workInProgressHook.next = hook;
		return workInProgressHook;
	}
	function updateWorkInProgressHook() {
		if (null === currentHook) {
			var nextCurrentHook = currentlyRenderingFiber.alternate;
			nextCurrentHook = null !== nextCurrentHook ? nextCurrentHook.memoizedState : null;
		} else nextCurrentHook = currentHook.next;
		var nextWorkInProgressHook = null === workInProgressHook ? currentlyRenderingFiber.memoizedState : workInProgressHook.next;
		if (null !== nextWorkInProgressHook) workInProgressHook = nextWorkInProgressHook, currentHook = nextCurrentHook;
		else {
			if (null === nextCurrentHook) {
				if (null === currentlyRenderingFiber.alternate) throw Error(formatProdErrorMessage(467));
				throw Error(formatProdErrorMessage(310));
			}
			currentHook = nextCurrentHook;
			nextCurrentHook = {
				memoizedState: currentHook.memoizedState,
				baseState: currentHook.baseState,
				baseQueue: currentHook.baseQueue,
				queue: currentHook.queue,
				next: null
			};
			null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = nextCurrentHook : workInProgressHook = workInProgressHook.next = nextCurrentHook;
		}
		return workInProgressHook;
	}
	function createFunctionComponentUpdateQueue() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function useThenable(thenable) {
		var index = thenableIndexCounter;
		thenableIndexCounter += 1;
		null === thenableState && (thenableState = []);
		thenable = trackUsedThenable(thenableState, thenable, index);
		index = currentlyRenderingFiber;
		null === (null === workInProgressHook ? index.memoizedState : workInProgressHook.next) && (index = index.alternate, ReactSharedInternals.H = null === index || null === index.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate);
		return thenable;
	}
	function use(usable) {
		if (null !== usable && "object" === typeof usable) {
			if ("function" === typeof usable.then) return useThenable(usable);
			if (usable.$$typeof === REACT_RECOVERABLE_TYPE) return;
			if (usable.$$typeof === REACT_CONTEXT_TYPE) return readContext(usable);
		}
		throw Error(formatProdErrorMessage(438, String(usable)));
	}
	function useMemoCache(size) {
		var memoCache = null, updateQueue = currentlyRenderingFiber.updateQueue;
		null !== updateQueue && (memoCache = updateQueue.memoCache);
		if (null == memoCache) {
			var current = currentlyRenderingFiber.alternate;
			null !== current && (current = current.updateQueue, null !== current && (current = current.memoCache, null != current && (memoCache = {
				data: current.data.map(function(array) {
					return array.slice();
				}),
				index: 0
			})));
		}
		memoCache ??= {
			data: [],
			index: 0
		};
		null === updateQueue && (updateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = updateQueue);
		updateQueue.memoCache = memoCache;
		updateQueue = memoCache.data[memoCache.index];
		if (void 0 === updateQueue) for (updateQueue = memoCache.data[memoCache.index] = Array(size), current = 0; current < size; current++) updateQueue[current] = REACT_MEMO_CACHE_SENTINEL;
		memoCache.index++;
		return updateQueue;
	}
	function basicStateReducer(state, action) {
		return "function" === typeof action ? action(state) : action;
	}
	function updateReducer(reducer) {
		return updateReducerImpl(updateWorkInProgressHook(), currentHook, reducer);
	}
	function updateReducerImpl(hook, current, reducer) {
		var queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var baseQueue = hook.baseQueue, pendingQueue = queue.pending;
		if (null !== pendingQueue) {
			if (null !== baseQueue) {
				var baseFirst = baseQueue.next;
				baseQueue.next = pendingQueue.next;
				pendingQueue.next = baseFirst;
			}
			current.baseQueue = baseQueue = pendingQueue;
			queue.pending = null;
		}
		pendingQueue = hook.baseState;
		if (null === baseQueue) hook.memoizedState = pendingQueue;
		else {
			current = baseQueue.next;
			var newBaseQueueFirst = baseFirst = null, newBaseQueueLast = null, update = current, didReadFromEntangledAsyncAction$64 = !1;
			do {
				var updateLane = update.lane & -536870913;
				if (updateLane !== update.lane ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					var revertLane = update.revertLane;
					if (0 === revertLane) null !== newBaseQueueLast && (newBaseQueueLast = newBaseQueueLast.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}), updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
					else if ((renderLanes & revertLane) === revertLane) {
						update = update.next;
						revertLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
						continue;
					} else updateLane = {
						lane: 0,
						revertLane: update.revertLane,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = updateLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = updateLane, currentlyRenderingFiber.lanes |= revertLane, workInProgressRootSkippedLanes |= revertLane;
					updateLane = update.action;
					shouldDoubleInvokeUserFnsInHooksDEV && reducer(pendingQueue, updateLane);
					pendingQueue = update.hasEagerState ? update.eagerState : reducer(pendingQueue, updateLane);
				} else revertLane = {
					lane: updateLane,
					revertLane: update.revertLane,
					gesture: update.gesture,
					action: update.action,
					hasEagerState: update.hasEagerState,
					eagerState: update.eagerState,
					next: null
				}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = revertLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = revertLane, currentlyRenderingFiber.lanes |= updateLane, workInProgressRootSkippedLanes |= updateLane;
				update = update.next;
			} while (null !== update && update !== current);
			null === newBaseQueueLast ? baseFirst = pendingQueue : newBaseQueueLast.next = newBaseQueueFirst;
			if (!objectIs(pendingQueue, hook.memoizedState) && (didReceiveUpdate = !0, didReadFromEntangledAsyncAction$64 && (reducer = currentEntangledActionThenable, null !== reducer))) throw reducer;
			hook.memoizedState = pendingQueue;
			hook.baseState = baseFirst;
			hook.baseQueue = newBaseQueueLast;
			queue.lastRenderedState = pendingQueue;
		}
		null === baseQueue && (queue.lanes = 0);
		return [hook.memoizedState, queue.dispatch];
	}
	function rerenderReducer(reducer) {
		var hook = updateWorkInProgressHook(), queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var dispatch = queue.dispatch, lastRenderPhaseUpdate = queue.pending, newState = hook.memoizedState;
		if (null !== lastRenderPhaseUpdate) {
			queue.pending = null;
			var update = lastRenderPhaseUpdate = lastRenderPhaseUpdate.next;
			do
				newState = reducer(newState, update.action), update = update.next;
			while (update !== lastRenderPhaseUpdate);
			objectIs(newState, hook.memoizedState) || (didReceiveUpdate = !0);
			hook.memoizedState = newState;
			null === hook.baseQueue && (hook.baseState = newState);
			queue.lastRenderedState = newState;
		}
		return [newState, dispatch];
	}
	function updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
		var fiber = currentlyRenderingFiber, hook = updateWorkInProgressHook(), isHydrating$jscomp$0 = isHydrating;
		if (isHydrating$jscomp$0) {
			if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
			getServerSnapshot = getServerSnapshot();
		} else getServerSnapshot = getSnapshot();
		var snapshotChanged = !objectIs((currentHook || hook).memoizedState, getServerSnapshot);
		snapshotChanged && (hook.memoizedState = getServerSnapshot, didReceiveUpdate = !0);
		hook = hook.queue;
		updateEffect(subscribeToStore.bind(null, fiber, hook, subscribe), [subscribe]);
		subscribe = hook.getSnapshot !== getSnapshot || snapshotChanged || null !== workInProgressHook && 0 !== (workInProgressHook.memoizedState.tag & 1);
		pushSimpleEffect(subscribe ? 9 : 8, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, hook, getServerSnapshot, getSnapshot), null);
		if (subscribe) {
			fiber.flags |= 2048;
			if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
			isHydrating$jscomp$0 || 0 !== (renderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
		}
		return getServerSnapshot;
	}
	function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {
		fiber.flags |= 16384;
		fiber = {
			getSnapshot,
			value: renderedSnapshot
		};
		getSnapshot = currentlyRenderingFiber.updateQueue;
		null === getSnapshot ? (getSnapshot = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = getSnapshot, getSnapshot.stores = [fiber]) : (renderedSnapshot = getSnapshot.stores, null === renderedSnapshot ? getSnapshot.stores = [fiber] : renderedSnapshot.push(fiber));
	}
	function updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot) {
		inst.value = nextSnapshot;
		inst.getSnapshot = getSnapshot;
		checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
	}
	function subscribeToStore(fiber, inst, subscribe) {
		return subscribe(function() {
			checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
		});
	}
	function checkIfSnapshotChanged(inst) {
		var latestGetSnapshot = inst.getSnapshot;
		inst = inst.value;
		try {
			var nextValue = latestGetSnapshot();
			return !objectIs(inst, nextValue);
		} catch (error) {
			return !0;
		}
	}
	function forceStoreRerender(fiber) {
		var root = enqueueConcurrentRenderForLane(fiber, 2);
		null !== root && scheduleUpdateOnFiber(root, fiber, 2);
	}
	function mountStateImpl(initialState) {
		var hook = mountWorkInProgressHook();
		if ("function" === typeof initialState) {
			var initialStateInitializer = initialState;
			initialState = initialStateInitializer();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					initialStateInitializer();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
		}
		hook.memoizedState = hook.baseState = initialState;
		hook.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: basicStateReducer,
			lastRenderedState: initialState
		};
		return hook;
	}
	function updateOptimisticImpl(hook, current, passthrough, reducer) {
		hook.baseState = passthrough;
		return updateReducerImpl(hook, currentHook, "function" === typeof reducer ? reducer : basicStateReducer);
	}
	function dispatchActionState(fiber, actionQueue, setPendingState, setState, payload) {
		if (isRenderPhaseUpdate(fiber)) throw Error(formatProdErrorMessage(485));
		fiber = actionQueue.action;
		if (null !== fiber) {
			var actionNode = {
				payload,
				action: fiber,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(listener) {
					actionNode.listeners.push(listener);
				}
			};
			null !== ReactSharedInternals.T ? setPendingState(!0) : actionNode.isTransition = !1;
			setState(actionNode);
			setPendingState = actionQueue.pending;
			null === setPendingState ? (actionNode.next = actionQueue.pending = actionNode, runActionStateAction(actionQueue, actionNode)) : (actionNode.next = setPendingState.next, actionQueue.pending = setPendingState.next = actionNode);
		}
	}
	function runActionStateAction(actionQueue, node) {
		var action = node.action, payload = node.payload, prevState = actionQueue.state;
		if (node.isTransition) {
			var prevTransition = ReactSharedInternals.T, currentTransition = {};
			currentTransition.types = null !== prevTransition ? prevTransition.types : null;
			ReactSharedInternals.T = currentTransition;
			try {
				var returnValue = action(prevState, payload), onStartTransitionFinish = ReactSharedInternals.S;
				null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
				handleActionReturnValue(actionQueue, node, returnValue);
			} catch (error) {
				onActionError(actionQueue, node, error);
			} finally {
				null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
			}
		} else try {
			prevTransition = action(prevState, payload), handleActionReturnValue(actionQueue, node, prevTransition);
		} catch (error$70) {
			onActionError(actionQueue, node, error$70);
		}
	}
	function handleActionReturnValue(actionQueue, node, returnValue) {
		null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then ? returnValue.then(function(nextState) {
			onActionSuccess(actionQueue, node, nextState);
		}, function(error) {
			return onActionError(actionQueue, node, error);
		}) : onActionSuccess(actionQueue, node, returnValue);
	}
	function onActionSuccess(actionQueue, actionNode, nextState) {
		actionNode.status = "fulfilled";
		actionNode.value = nextState;
		notifyActionListeners(actionNode);
		actionQueue.state = nextState;
		actionNode = actionQueue.pending;
		null !== actionNode && (nextState = actionNode.next, nextState === actionNode ? actionQueue.pending = null : (nextState = nextState.next, actionNode.next = nextState, runActionStateAction(actionQueue, nextState)));
	}
	function onActionError(actionQueue, actionNode, error) {
		var last = actionQueue.pending;
		actionQueue.pending = null;
		if (null !== last) {
			last = last.next;
			do
				actionNode.status = "rejected", actionNode.reason = error, notifyActionListeners(actionNode), actionNode = actionNode.next;
			while (actionNode !== last);
		}
		actionQueue.action = null;
	}
	function notifyActionListeners(actionNode) {
		actionNode = actionNode.listeners;
		for (var i = 0; i < actionNode.length; i++) (0, actionNode[i])();
	}
	function actionStateReducer(oldState, newState) {
		return newState;
	}
	function mountActionState(action, initialStateProp) {
		if (isHydrating) {
			var ssrFormState = workInProgressRoot.formState;
			if (null !== ssrFormState) {
				a: {
					var JSCompiler_inline_result = currentlyRenderingFiber;
					if (isHydrating) {
						if (nextHydratableInstance) {
							b: {
								var JSCompiler_inline_result$jscomp$0 = nextHydratableInstance;
								for (var inRootOrSingleton = rootOrSingletonContext; 8 !== JSCompiler_inline_result$jscomp$0.nodeType;) {
									if (!inRootOrSingleton) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
									JSCompiler_inline_result$jscomp$0 = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
									if (null === JSCompiler_inline_result$jscomp$0) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
								}
								inRootOrSingleton = JSCompiler_inline_result$jscomp$0.data;
								JSCompiler_inline_result$jscomp$0 = "F!" === inRootOrSingleton || "F" === inRootOrSingleton ? JSCompiler_inline_result$jscomp$0 : null;
							}
							if (JSCompiler_inline_result$jscomp$0) {
								nextHydratableInstance = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
								JSCompiler_inline_result = "F!" === JSCompiler_inline_result$jscomp$0.data;
								break a;
							}
						}
						throwOnHydrationMismatch(JSCompiler_inline_result);
					}
					JSCompiler_inline_result = !1;
				}
				JSCompiler_inline_result && (initialStateProp = ssrFormState[0]);
			}
		}
		ssrFormState = mountWorkInProgressHook();
		ssrFormState.memoizedState = ssrFormState.baseState = initialStateProp;
		JSCompiler_inline_result = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: actionStateReducer,
			lastRenderedState: initialStateProp
		};
		ssrFormState.queue = JSCompiler_inline_result;
		ssrFormState = dispatchSetState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result);
		JSCompiler_inline_result.dispatch = ssrFormState;
		JSCompiler_inline_result = mountStateImpl(!1);
		inRootOrSingleton = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !1, JSCompiler_inline_result.queue);
		JSCompiler_inline_result = mountWorkInProgressHook();
		JSCompiler_inline_result$jscomp$0 = {
			state: initialStateProp,
			dispatch: null,
			action,
			pending: null
		};
		JSCompiler_inline_result.queue = JSCompiler_inline_result$jscomp$0;
		ssrFormState = dispatchActionState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result$jscomp$0, inRootOrSingleton, ssrFormState);
		JSCompiler_inline_result$jscomp$0.dispatch = ssrFormState;
		JSCompiler_inline_result.memoizedState = action;
		return [
			initialStateProp,
			ssrFormState,
			!1
		];
	}
	function updateActionState(action) {
		return updateActionStateImpl(updateWorkInProgressHook(), currentHook, action);
	}
	function updateActionStateImpl(stateHook, currentStateHook, action) {
		currentStateHook = updateReducerImpl(stateHook, currentStateHook, actionStateReducer)[0];
		stateHook = updateReducer(basicStateReducer)[0];
		if ("object" === typeof currentStateHook && null !== currentStateHook && "function" === typeof currentStateHook.then) try {
			var state = useThenable(currentStateHook);
		} catch (x) {
			if (x === SuspenseException) throw SuspenseActionException;
			throw x;
		}
		else state = currentStateHook;
		currentStateHook = updateWorkInProgressHook();
		var actionQueue = currentStateHook.queue, dispatch = actionQueue.dispatch;
		action !== currentStateHook.memoizedState && (currentlyRenderingFiber.flags |= 2048, pushSimpleEffect(9, { destroy: void 0 }, actionStateActionEffect.bind(null, actionQueue, action), null));
		return [
			state,
			dispatch,
			stateHook
		];
	}
	function actionStateActionEffect(actionQueue, action) {
		actionQueue.action = action;
	}
	function rerenderActionState(action) {
		var stateHook = updateWorkInProgressHook(), currentStateHook = currentHook;
		if (null !== currentStateHook) return updateActionStateImpl(stateHook, currentStateHook, action);
		updateWorkInProgressHook();
		stateHook = stateHook.memoizedState;
		currentStateHook = updateWorkInProgressHook();
		var dispatch = currentStateHook.queue.dispatch;
		currentStateHook.memoizedState = action;
		return [
			stateHook,
			dispatch,
			!1
		];
	}
	function pushSimpleEffect(tag, inst, create, deps) {
		tag = {
			tag,
			create,
			deps,
			inst,
			next: null
		};
		inst = currentlyRenderingFiber.updateQueue;
		null === inst && (inst = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = inst);
		create = inst.lastEffect;
		null === create ? inst.lastEffect = tag.next = tag : (deps = create.next, create.next = tag, tag.next = deps, inst.lastEffect = tag);
		return tag;
	}
	function updateRef() {
		return updateWorkInProgressHook().memoizedState;
	}
	function mountEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = mountWorkInProgressHook();
		currentlyRenderingFiber.flags |= fiberFlags;
		hook.memoizedState = pushSimpleEffect(1 | hookFlags, { destroy: void 0 }, create, void 0 === deps ? null : deps);
	}
	function updateEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var inst = hook.memoizedState.inst;
		null !== currentHook && null !== deps && areHookInputsEqual(deps, currentHook.memoizedState.deps) ? hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, deps) : (currentlyRenderingFiber.flags |= fiberFlags, hook.memoizedState = pushSimpleEffect(1 | hookFlags, inst, create, deps));
	}
	function mountEffect(create, deps) {
		mountEffectImpl(8390656, 8, create, deps);
	}
	function updateEffect(create, deps) {
		updateEffectImpl(2048, 8, create, deps);
	}
	function useEffectEventImpl(payload) {
		currentlyRenderingFiber.flags |= 4;
		var componentUpdateQueue = currentlyRenderingFiber.updateQueue;
		if (null === componentUpdateQueue) componentUpdateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = componentUpdateQueue, componentUpdateQueue.events = [payload];
		else {
			var events = componentUpdateQueue.events;
			null === events ? componentUpdateQueue.events = [payload] : events.push(payload);
		}
	}
	function updateEvent(callback) {
		var ref = updateWorkInProgressHook().memoizedState;
		useEffectEventImpl({
			ref,
			nextImpl: callback
		});
		return function() {
			if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
			return ref.impl.apply(void 0, arguments);
		};
	}
	function updateInsertionEffect(create, deps) {
		return updateEffectImpl(4, 2, create, deps);
	}
	function updateLayoutEffect(create, deps) {
		return updateEffectImpl(4, 4, create, deps);
	}
	function imperativeHandleEffect(create, ref) {
		if ("function" === typeof ref) {
			create = create();
			var refCleanup = ref(create);
			return function() {
				"function" === typeof refCleanup ? refCleanup() : ref(null);
			};
		}
		if (null !== ref && void 0 !== ref) return create = create(), ref.current = create, function() {
			ref.current = null;
		};
	}
	function updateImperativeHandle(ref, create, deps) {
		deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
		updateEffectImpl(4, 4, imperativeHandleEffect.bind(null, create, ref), deps);
	}
	function mountDebugValue() {}
	function updateCallback(callback, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		hook.memoizedState = [callback, deps];
		return callback;
	}
	function updateMemo(nextCreate, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		prevState = nextCreate();
		if (shouldDoubleInvokeUserFnsInHooksDEV) {
			setIsStrictModeForDevtools(!0);
			try {
				nextCreate();
			} finally {
				setIsStrictModeForDevtools(!1);
			}
		}
		hook.memoizedState = [prevState, deps];
		return prevState;
	}
	function mountDeferredValueImpl(hook, value, initialValue) {
		if (void 0 === initialValue || 0 !== (renderLanes & 1073741824) && 0 === (workInProgressRootRenderLanes & 261930)) return hook.memoizedState = value;
		hook.memoizedState = initialValue;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return initialValue;
	}
	function updateDeferredValueImpl(hook, prevValue, value, initialValue) {
		if (objectIs(value, prevValue)) return value;
		if (null !== currentTreeHiddenStackCursor.current) return hook = mountDeferredValueImpl(hook, value, initialValue), objectIs(hook, prevValue) || (didReceiveUpdate = !0), hook;
		if (0 === (renderLanes & 106) || 0 !== (renderLanes & 1073741824) && 0 === (workInProgressRootRenderLanes & 261930)) return didReceiveUpdate = !0, hook.memoizedState = value;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return prevValue;
	}
	function startTransition(fiber, queue, pendingState, finishedState, callback) {
		var previousPriority = ReactDOMSharedInternals.p;
		ReactDOMSharedInternals.p = 0 !== previousPriority && 8 > previousPriority ? previousPriority : 8;
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		dispatchOptimisticSetState(fiber, !1, queue, pendingState);
		try {
			var returnValue = callback(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			if (null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then) dispatchSetStateInternal(fiber, queue, chainThenableValue(returnValue, finishedState), requestUpdateLane(fiber));
			else dispatchSetStateInternal(fiber, queue, finishedState, requestUpdateLane(fiber));
		} catch (error) {
			dispatchSetStateInternal(fiber, queue, {
				then: function() {},
				status: "rejected",
				reason: error
			}, requestUpdateLane());
		} finally {
			ReactDOMSharedInternals.p = previousPriority, null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function noop() {}
	function startHostTransition(formFiber, pendingState, action, formData) {
		if (5 !== formFiber.tag) throw Error(formatProdErrorMessage(476));
		var queue = ensureFormComponentIsStateful(formFiber).queue;
		startTransition(formFiber, queue, pendingState, sharedNotPendingObject, null === action ? noop : function() {
			requestFormReset$1(formFiber);
			return action(formData);
		});
	}
	function ensureFormComponentIsStateful(formFiber) {
		var existingStateHook = formFiber.memoizedState;
		if (null !== existingStateHook) return existingStateHook;
		existingStateHook = {
			memoizedState: sharedNotPendingObject,
			baseState: sharedNotPendingObject,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: sharedNotPendingObject
			},
			next: null
		};
		var initialResetState = {};
		existingStateHook.next = {
			memoizedState: initialResetState,
			baseState: initialResetState,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: initialResetState
			},
			next: null
		};
		formFiber.memoizedState = existingStateHook;
		formFiber = formFiber.alternate;
		null !== formFiber && (formFiber.memoizedState = existingStateHook);
		return existingStateHook;
	}
	function requestFormReset$1(formFiber) {
		var stateHook = ensureFormComponentIsStateful(formFiber);
		null === stateHook.next && (stateHook = formFiber.alternate.memoizedState);
		dispatchSetStateInternal(formFiber, stateHook.next.queue, {}, requestUpdateLane());
	}
	function useHostTransitionStatus() {
		return readContext(HostTransitionContext);
	}
	function updateId() {
		return updateWorkInProgressHook().memoizedState;
	}
	function updateRefresh() {
		return updateWorkInProgressHook().memoizedState;
	}
	function refreshCache(fiber) {
		for (var provider = fiber.return; null !== provider;) {
			switch (provider.tag) {
				case 24:
				case 3:
					var lane = requestUpdateLane();
					fiber = createUpdate(lane);
					var root$73 = enqueueUpdate(provider, fiber, lane);
					null !== root$73 && (scheduleUpdateOnFiber(root$73, provider, lane), entangleTransitions(root$73, provider, lane));
					provider = { cache: createCache() };
					fiber.payload = provider;
					return;
			}
			provider = provider.return;
		}
	}
	function dispatchReducerAction(fiber, queue, action) {
		var lane = requestUpdateLane();
		action = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		isRenderPhaseUpdate(fiber) ? enqueueRenderPhaseUpdate(queue, action) : (action = enqueueConcurrentHookUpdate(fiber, queue, action, lane), null !== action && (scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane)));
	}
	function dispatchSetState(fiber, queue, action) {
		dispatchSetStateInternal(fiber, queue, action, requestUpdateLane());
	}
	function dispatchSetStateInternal(fiber, queue, action, lane) {
		var update = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) enqueueRenderPhaseUpdate(queue, update);
		else {
			var alternate = fiber.alternate;
			if (0 === fiber.lanes && (null === alternate || 0 === alternate.lanes) && (alternate = queue.lastRenderedReducer, null !== alternate)) try {
				var currentState = queue.lastRenderedState, eagerState = alternate(currentState, action);
				update.hasEagerState = !0;
				update.eagerState = eagerState;
				if (objectIs(eagerState, currentState)) return enqueueUpdate$1(fiber, queue, update, 0), null === workInProgressRoot && finishQueueingConcurrentUpdates(), !1;
			} catch (error) {}
			action = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
			if (null !== action) return scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane), !0;
		}
		return !1;
	}
	function dispatchOptimisticSetState(fiber, throwIfDuringRender, queue, action) {
		action = {
			lane: 2,
			revertLane: requestTransitionLane(),
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) {
			if (throwIfDuringRender) throw Error(formatProdErrorMessage(479));
		} else throwIfDuringRender = enqueueConcurrentHookUpdate(fiber, queue, action, 2), null !== throwIfDuringRender && scheduleUpdateOnFiber(throwIfDuringRender, fiber, 2);
	}
	function isRenderPhaseUpdate(fiber) {
		var alternate = fiber.alternate;
		return fiber === currentlyRenderingFiber || null !== alternate && alternate === currentlyRenderingFiber;
	}
	function enqueueRenderPhaseUpdate(queue, update) {
		didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = !0;
		var pending = queue.pending;
		null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
		queue.pending = update;
	}
	function entangleTransitionUpdate(root, queue, lane) {
		if (0 !== (lane & 4194048)) {
			var queueLanes = queue.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			queue.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	var ContextOnlyDispatcher = {
		readContext,
		use,
		useCallback: throwInvalidHookError,
		useContext: throwInvalidHookError,
		useEffect: throwInvalidHookError,
		useImperativeHandle: throwInvalidHookError,
		useLayoutEffect: throwInvalidHookError,
		useInsertionEffect: throwInvalidHookError,
		useMemo: throwInvalidHookError,
		useReducer: throwInvalidHookError,
		useRef: throwInvalidHookError,
		useState: throwInvalidHookError,
		useDebugValue: throwInvalidHookError,
		useDeferredValue: throwInvalidHookError,
		useTransition: throwInvalidHookError,
		useSyncExternalStore: throwInvalidHookError,
		useId: throwInvalidHookError,
		useHostTransitionStatus: throwInvalidHookError,
		useFormState: throwInvalidHookError,
		useActionState: throwInvalidHookError,
		useOptimistic: throwInvalidHookError,
		useMemoCache: throwInvalidHookError,
		useCacheRefresh: throwInvalidHookError,
		useEffectEvent: throwInvalidHookError
	};
	var HooksDispatcherOnMount = {
		readContext,
		use,
		useCallback: function(callback, deps) {
			mountWorkInProgressHook().memoizedState = [callback, void 0 === deps ? null : deps];
			return callback;
		},
		useContext: readContext,
		useEffect: mountEffect,
		useImperativeHandle: function(ref, create, deps) {
			deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
			mountEffectImpl(4194308, 4, imperativeHandleEffect.bind(null, create, ref), deps);
		},
		useLayoutEffect: function(create, deps) {
			return mountEffectImpl(4194308, 4, create, deps);
		},
		useInsertionEffect: function(create, deps) {
			mountEffectImpl(4, 2, create, deps);
		},
		useMemo: function(nextCreate, deps) {
			var hook = mountWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var nextValue = nextCreate();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					nextCreate();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
			hook.memoizedState = [nextValue, deps];
			return nextValue;
		},
		useReducer: function(reducer, initialArg, init) {
			var hook = mountWorkInProgressHook();
			if (void 0 !== init) {
				var initialState = init(initialArg);
				if (shouldDoubleInvokeUserFnsInHooksDEV) {
					setIsStrictModeForDevtools(!0);
					try {
						init(initialArg);
					} finally {
						setIsStrictModeForDevtools(!1);
					}
				}
			} else initialState = initialArg;
			hook.memoizedState = hook.baseState = initialState;
			reducer = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: reducer,
				lastRenderedState: initialState
			};
			hook.queue = reducer;
			reducer = reducer.dispatch = dispatchReducerAction.bind(null, currentlyRenderingFiber, reducer);
			return [hook.memoizedState, reducer];
		},
		useRef: function(initialValue) {
			var hook = mountWorkInProgressHook();
			initialValue = { current: initialValue };
			return hook.memoizedState = initialValue;
		},
		useState: function(initialState) {
			initialState = mountStateImpl(initialState);
			var queue = initialState.queue, dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
			queue.dispatch = dispatch;
			return [initialState.memoizedState, dispatch];
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return mountDeferredValueImpl(mountWorkInProgressHook(), value, initialValue);
		},
		useTransition: function() {
			var stateHook = mountStateImpl(!1);
			stateHook = startTransition.bind(null, currentlyRenderingFiber, stateHook.queue, !0, !1);
			mountWorkInProgressHook().memoizedState = stateHook;
			return [!1, stateHook];
		},
		useSyncExternalStore: function(subscribe, getSnapshot, getServerSnapshot) {
			var fiber = currentlyRenderingFiber, hook = mountWorkInProgressHook();
			if (isHydrating) {
				if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
				getServerSnapshot = getServerSnapshot();
			} else {
				getServerSnapshot = getSnapshot();
				if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
				0 !== (workInProgressRootRenderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
			}
			hook.memoizedState = getServerSnapshot;
			var inst = {
				value: getServerSnapshot,
				getSnapshot
			};
			hook.queue = inst;
			mountEffect(subscribeToStore.bind(null, fiber, inst, subscribe), [subscribe]);
			fiber.flags |= 2048;
			pushSimpleEffect(9, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, inst, getServerSnapshot, getSnapshot), null);
			return getServerSnapshot;
		},
		useId: function() {
			var hook = mountWorkInProgressHook(), identifierPrefix = workInProgressRoot.identifierPrefix;
			if (isHydrating) {
				var JSCompiler_inline_result = treeContextOverflow;
				var idWithLeadingBit = treeContextId;
				JSCompiler_inline_result = (idWithLeadingBit & ~(1 << 32 - clz32(idWithLeadingBit) - 1)).toString(32) + JSCompiler_inline_result;
				identifierPrefix = "_" + identifierPrefix + "R_" + JSCompiler_inline_result;
				JSCompiler_inline_result = localIdCounter++;
				0 < JSCompiler_inline_result && (identifierPrefix += "H" + JSCompiler_inline_result.toString(32));
				identifierPrefix += "_";
			} else JSCompiler_inline_result = globalClientIdCounter++, identifierPrefix = "_" + identifierPrefix + "r_" + JSCompiler_inline_result.toString(32) + "_";
			return hook.memoizedState = identifierPrefix;
		},
		useHostTransitionStatus,
		useFormState: mountActionState,
		useActionState: mountActionState,
		useOptimistic: function(passthrough) {
			var hook = mountWorkInProgressHook();
			hook.memoizedState = hook.baseState = passthrough;
			var queue = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			hook.queue = queue;
			hook = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !0, queue);
			queue.dispatch = hook;
			return [passthrough, hook];
		},
		useMemoCache,
		useCacheRefresh: function() {
			return mountWorkInProgressHook().memoizedState = refreshCache.bind(null, currentlyRenderingFiber);
		},
		useEffectEvent: function(callback) {
			var hook = mountWorkInProgressHook(), ref = { impl: callback };
			hook.memoizedState = ref;
			return function() {
				if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
				return ref.impl.apply(void 0, arguments);
			};
		}
	};
	var HooksDispatcherOnUpdate = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: updateReducer,
		useRef: updateRef,
		useState: function() {
			return updateReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return updateDeferredValueImpl(updateWorkInProgressHook(), currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = updateReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: updateActionState,
		useActionState: updateActionState,
		useOptimistic: function(passthrough, reducer) {
			return updateOptimisticImpl(updateWorkInProgressHook(), currentHook, passthrough, reducer);
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	var HooksDispatcherOnRerender = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: rerenderReducer,
		useRef: updateRef,
		useState: function() {
			return rerenderReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			var hook = updateWorkInProgressHook();
			return null === currentHook ? mountDeferredValueImpl(hook, value, initialValue) : updateDeferredValueImpl(hook, currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = rerenderReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: rerenderActionState,
		useActionState: rerenderActionState,
		useOptimistic: function(passthrough, reducer) {
			var hook = updateWorkInProgressHook();
			if (null !== currentHook) return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
			hook.baseState = passthrough;
			return [passthrough, hook.queue.dispatch];
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	function applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, nextProps) {
		ctor = workInProgress.memoizedState;
		getDerivedStateFromProps = getDerivedStateFromProps(nextProps, ctor);
		getDerivedStateFromProps = null === getDerivedStateFromProps || void 0 === getDerivedStateFromProps ? ctor : assign({}, ctor, getDerivedStateFromProps);
		workInProgress.memoizedState = getDerivedStateFromProps;
		0 === workInProgress.lanes && (workInProgress.updateQueue.baseState = getDerivedStateFromProps);
	}
	var classComponentUpdater = {
		enqueueSetState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueReplaceState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 1;
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueForceUpdate: function(inst, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 2;
			void 0 !== callback && null !== callback && (update.callback = callback);
			callback = enqueueUpdate(inst, update, lane);
			null !== callback && (scheduleUpdateOnFiber(callback, inst, lane), entangleTransitions(callback, inst, lane));
		}
	};
	function checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) {
		workInProgress = workInProgress.stateNode;
		return "function" === typeof workInProgress.shouldComponentUpdate ? workInProgress.shouldComponentUpdate(newProps, newState, nextContext) : ctor.prototype && ctor.prototype.isPureReactComponent ? !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState) : !0;
	}
	function callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext) {
		workInProgress = instance.state;
		"function" === typeof instance.componentWillReceiveProps && instance.componentWillReceiveProps(newProps, nextContext);
		"function" === typeof instance.UNSAFE_componentWillReceiveProps && instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
		instance.state !== workInProgress && classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
	}
	function resolveClassComponentProps(Component, baseProps) {
		var newProps = baseProps;
		if ("ref" in baseProps) {
			newProps = {};
			for (var propName in baseProps) "ref" !== propName && (newProps[propName] = baseProps[propName]);
		}
		if (Component = Component.defaultProps) {
			newProps === baseProps && (newProps = assign({}, newProps));
			for (var propName$77 in Component) void 0 === newProps[propName$77] && (newProps[propName$77] = Component[propName$77]);
		}
		return newProps;
	}
	function defaultOnUncaughtError(error) {
		reportGlobalError(error);
	}
	function defaultOnCaughtError(error) {
		console.error(error);
	}
	function defaultOnRecoverableError(error) {
		reportGlobalError(error);
	}
	function logUncaughtError(root, errorInfo) {
		try {
			var onUncaughtError = root.onUncaughtError;
			onUncaughtError(errorInfo.value, { componentStack: errorInfo.stack });
		} catch (e$78) {
			setTimeout(function() {
				throw e$78;
			});
		}
	}
	function logCaughtError(root, boundary, errorInfo) {
		try {
			var onCaughtError = root.onCaughtError;
			onCaughtError(errorInfo.value, {
				componentStack: errorInfo.stack,
				errorBoundary: 1 === boundary.tag ? boundary.stateNode : null
			});
		} catch (e$79) {
			setTimeout(function() {
				throw e$79;
			});
		}
	}
	function createRootErrorUpdate(root, errorInfo, lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		lane.payload = { element: null };
		lane.callback = function() {
			logUncaughtError(root, errorInfo);
		};
		return lane;
	}
	function createClassErrorUpdate(lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		return lane;
	}
	function initializeClassErrorUpdate(update, root, fiber, errorInfo) {
		var getDerivedStateFromError = fiber.type.getDerivedStateFromError;
		if ("function" === typeof getDerivedStateFromError) {
			var error = errorInfo.value;
			update.payload = function() {
				return getDerivedStateFromError(error);
			};
			update.callback = function() {
				logCaughtError(root, fiber, errorInfo);
			};
		}
		var inst = fiber.stateNode;
		null !== inst && "function" === typeof inst.componentDidCatch && (update.callback = function() {
			logCaughtError(root, fiber, errorInfo);
			"function" !== typeof getDerivedStateFromError && (null === legacyErrorBoundariesThatAlreadyFailed ? legacyErrorBoundariesThatAlreadyFailed = /* @__PURE__ */ new Set([this]) : legacyErrorBoundariesThatAlreadyFailed.add(this));
			var stack = errorInfo.stack;
			this.componentDidCatch(errorInfo.value, { componentStack: null !== stack ? stack : "" });
		});
	}
	function throwException(root, returnFiber, sourceFiber, value, rootRenderLanes) {
		sourceFiber.flags |= 32768;
		if (null !== value && "object" === typeof value && "function" === typeof value.then) {
			returnFiber = sourceFiber.alternate;
			null !== returnFiber && propagateParentContextChanges(returnFiber, sourceFiber, rootRenderLanes, !0);
			sourceFiber = suspenseHandlerStackCursor.current;
			if (null !== sourceFiber) {
				switch (sourceFiber.tag) {
					case 31:
					case 13:
					case 19: return null === shellBoundary ? renderDidSuspendDelayIfPossible() : null === sourceFiber.alternate && 0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 3), sourceFiber.flags &= -257, sourceFiber.flags |= 65536, sourceFiber.lanes = rootRenderLanes, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? sourceFiber.updateQueue = /* @__PURE__ */ new Set([value]) : returnFiber.add(value), attachPingListener(root, value, rootRenderLanes)), !1;
					case 22: return sourceFiber.flags |= 65536, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? (returnFiber = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([value])
					}, sourceFiber.updateQueue = returnFiber) : (sourceFiber = returnFiber.retryQueue, null === sourceFiber ? returnFiber.retryQueue = /* @__PURE__ */ new Set([value]) : sourceFiber.add(value)), attachPingListener(root, value, rootRenderLanes)), !1;
				}
				throw Error(formatProdErrorMessage(435, sourceFiber.tag));
			}
			attachPingListener(root, value, rootRenderLanes);
			renderDidSuspendDelayIfPossible();
			return !1;
		}
		if (isHydrating) return returnFiber = suspenseHandlerStackCursor.current, null !== returnFiber ? (0 === (returnFiber.flags & 65536) && (returnFiber.flags |= 256), returnFiber.flags |= 65536, returnFiber.lanes = rootRenderLanes, value !== HydrationMismatchException && (root = Error(formatProdErrorMessage(422), { cause: value }), queueHydrationError(createCapturedValueAtFiber(root, sourceFiber)))) : (value !== HydrationMismatchException && (returnFiber = Error(formatProdErrorMessage(423), { cause: value }), queueHydrationError(createCapturedValueAtFiber(returnFiber, sourceFiber))), root = root.current.alternate, root.flags |= 65536, rootRenderLanes &= -rootRenderLanes, root.lanes |= rootRenderLanes, value = createCapturedValueAtFiber(value, sourceFiber), rootRenderLanes = createRootErrorUpdate(root.stateNode, value, rootRenderLanes), enqueueCapturedUpdate(root, rootRenderLanes), 4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2)), !1;
		var wrapperError = Error(formatProdErrorMessage(520), { cause: value });
		wrapperError = createCapturedValueAtFiber(wrapperError, sourceFiber);
		null === workInProgressRootConcurrentErrors ? workInProgressRootConcurrentErrors = [wrapperError] : workInProgressRootConcurrentErrors.push(wrapperError);
		4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2);
		if (null === returnFiber) return !0;
		value = createCapturedValueAtFiber(value, sourceFiber);
		sourceFiber = returnFiber;
		do {
			switch (sourceFiber.tag) {
				case 3: return sourceFiber.flags |= 65536, root = rootRenderLanes & -rootRenderLanes, sourceFiber.lanes |= root, root = createRootErrorUpdate(sourceFiber.stateNode, value, root), enqueueCapturedUpdate(sourceFiber, root), !1;
				case 1:
					returnFiber = sourceFiber.type;
					wrapperError = sourceFiber.stateNode;
					if (0 === (sourceFiber.flags & 128) && ("function" === typeof returnFiber.getDerivedStateFromError || null !== wrapperError && "function" === typeof wrapperError.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(wrapperError)))) return sourceFiber.flags |= 65536, rootRenderLanes &= -rootRenderLanes, sourceFiber.lanes |= rootRenderLanes, rootRenderLanes = createClassErrorUpdate(rootRenderLanes), initializeClassErrorUpdate(rootRenderLanes, root, sourceFiber, value), enqueueCapturedUpdate(sourceFiber, rootRenderLanes), !1;
					break;
				case 22: if (null !== sourceFiber.memoizedState) return sourceFiber.flags |= 65536, !1;
			}
			sourceFiber = sourceFiber.return;
		} while (null !== sourceFiber);
		return !1;
	}
	var SelectiveHydrationException = Error(formatProdErrorMessage(461));
	var didReceiveUpdate = !1;
	function reconcileChildren(current, workInProgress, nextChildren, renderLanes) {
		workInProgress.child = null === current ? mountChildFibers(workInProgress, null, nextChildren, renderLanes) : reconcileChildFibers(workInProgress, current.child, nextChildren, renderLanes);
	}
	function updateForwardRef(current, workInProgress, Component, nextProps, renderLanes) {
		Component = Component.render;
		var ref = workInProgress.ref;
		if ("ref" in nextProps) {
			var propsWithoutRef = {};
			for (var key in nextProps) "ref" !== key && (propsWithoutRef[key] = nextProps[key]);
		} else propsWithoutRef = nextProps;
		prepareToReadContext(workInProgress);
		nextProps = renderWithHooks(current, workInProgress, Component, propsWithoutRef, ref, renderLanes);
		key = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && key && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null === current) {
			var type = Component.type;
			if ("function" === typeof type && !shouldConstruct(type) && void 0 === type.defaultProps && null === Component.compare) return workInProgress.tag = 15, workInProgress.type = type, updateSimpleMemoComponent(current, workInProgress, type, nextProps, renderLanes);
			current = createFiberFromTypeAndProps(Component.type, null, nextProps, workInProgress, workInProgress.mode, renderLanes);
			current.ref = workInProgress.ref;
			current.return = workInProgress;
			return workInProgress.child = current;
		}
		type = current.child;
		if (!checkScheduledUpdateOrContext(current, renderLanes)) {
			var prevProps = type.memoizedProps;
			Component = Component.compare;
			Component = null !== Component ? Component : shallowEqual;
			if (Component(prevProps, nextProps) && current.ref === workInProgress.ref) return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		workInProgress.flags |= 1;
		current = createWorkInProgress(type, nextProps);
		current.ref = workInProgress.ref;
		current.return = workInProgress;
		return workInProgress.child = current;
	}
	function updateSimpleMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null !== current) {
			var prevProps = current.memoizedProps;
			if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress.ref) if (didReceiveUpdate = !1, workInProgress.pendingProps = nextProps = prevProps, checkScheduledUpdateOrContext(current, renderLanes)) 0 !== (current.flags & 131072) && (didReceiveUpdate = !0);
			else return workInProgress.lanes = current.lanes, bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		return updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes);
	}
	function updateOffscreenComponent(current, workInProgress, renderLanes, nextProps) {
		var nextChildren = nextProps.children, prevState = null !== current ? current.memoizedState : null;
		null === current && null === workInProgress.stateNode && (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		if ("hidden" === nextProps.mode) {
			if (0 !== (workInProgress.flags & 128)) {
				prevState = null !== prevState ? prevState.baseLanes | renderLanes : renderLanes;
				if (null !== current) {
					nextProps = workInProgress.child = current.child;
					for (nextChildren = 0; null !== nextProps;) nextChildren = nextChildren | nextProps.lanes | nextProps.childLanes, nextProps = nextProps.sibling;
					nextProps = nextChildren & ~prevState;
				} else nextProps = 0, workInProgress.child = null;
				return deferHiddenOffscreenComponent(current, workInProgress, prevState, renderLanes, nextProps);
			}
			if (0 !== (renderLanes & 536870912)) workInProgress.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, null !== current && pushTransition(workInProgress, null !== prevState ? prevState.cachePool : null), null !== prevState ? pushHiddenContext(workInProgress, prevState) : reuseHiddenContextOnStack(), pushOffscreenSuspenseHandler(workInProgress);
			else return nextProps = workInProgress.lanes = 536870912, deferHiddenOffscreenComponent(current, workInProgress, null !== prevState ? prevState.baseLanes | renderLanes : renderLanes, renderLanes, nextProps);
		} else null !== prevState ? (pushTransition(workInProgress, prevState.cachePool), pushHiddenContext(workInProgress, prevState), reuseSuspenseHandlerOnStack(), workInProgress.memoizedState = null) : (null !== current && pushTransition(workInProgress, null), reuseHiddenContextOnStack(), reuseSuspenseHandlerOnStack());
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	function bailoutOffscreenComponent(current, workInProgress) {
		null !== current && 22 === current.tag || null !== workInProgress.stateNode || (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		return workInProgress.sibling;
	}
	function deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes) {
		var JSCompiler_inline_result = peekCacheFromPool();
		JSCompiler_inline_result = null === JSCompiler_inline_result ? null : {
			parent: CacheContext._currentValue,
			pool: JSCompiler_inline_result
		};
		workInProgress.memoizedState = {
			baseLanes: nextBaseLanes,
			cachePool: JSCompiler_inline_result
		};
		null !== current && pushTransition(workInProgress, null);
		reuseHiddenContextOnStack();
		pushOffscreenSuspenseHandler(workInProgress);
		null !== current && propagateParentContextChanges(current, workInProgress, renderLanes, !0);
		workInProgress.childLanes = remainingChildLanes;
		return null;
	}
	function mountActivityChildren(workInProgress, nextProps) {
		nextProps = mountWorkInProgressOffscreenFiber({
			mode: nextProps.mode,
			children: nextProps.children
		}, workInProgress.mode);
		nextProps.ref = workInProgress.ref;
		workInProgress.child = nextProps;
		nextProps.return = workInProgress;
		return nextProps;
	}
	function retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountActivityChildren(workInProgress, workInProgress.pendingProps);
		current.flags |= 2;
		popSuspenseHandler(workInProgress);
		workInProgress.memoizedState = null;
		return current;
	}
	function updateActivityComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, didSuspend = 0 !== (workInProgress.flags & 128);
		workInProgress.flags &= -129;
		if (null === current) {
			if (isHydrating) {
				if ("hidden" === nextProps.mode) return current = mountActivityChildren(workInProgress, nextProps), workInProgress.lanes = 536870912, current.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, bailoutOffscreenComponent(null, current);
				pushDehydratedActivitySuspenseHandler(workInProgress);
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" === current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				workInProgress.lanes = 536870912;
				return null;
			}
			return mountActivityChildren(workInProgress, nextProps);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated = prevState.dehydrated;
			pushDehydratedActivitySuspenseHandler(workInProgress);
			if (didSuspend) if (workInProgress.flags & 256) workInProgress.flags &= -257, workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			else if (null !== workInProgress.memoizedState) workInProgress.child = current.child, workInProgress.flags |= 128, workInProgress = null;
			else throw Error(formatProdErrorMessage(558));
			else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1), didSuspend = 0 !== (renderLanes & current.childLanes), didReceiveUpdate || didSuspend) {
				if (null === currentTreeHiddenStackCursor.current) {
					nextProps = workInProgressRoot;
					if (null !== nextProps && (dehydrated = getBumpedLaneForHydration(nextProps, renderLanes), 0 !== dehydrated && dehydrated !== prevState.retryLane)) throw prevState.retryLane = dehydrated, enqueueConcurrentRenderForLane(current, dehydrated), scheduleUpdateOnFiber(nextProps, current, dehydrated), SelectiveHydrationException;
					renderDidSuspendDelayIfPossible();
				}
				workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			} else current = prevState.treeContext, nextHydratableInstance = getNextHydratable(dehydrated.nextSibling), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !1, null !== current && restoreSuspendedTreeContext(workInProgress, current), workInProgress = mountActivityChildren(workInProgress, nextProps), workInProgress.flags |= 134221824;
			return workInProgress;
		}
		current = createWorkInProgress(current.child, {
			mode: nextProps.mode,
			children: nextProps.children
		});
		current.ref = workInProgress.ref;
		workInProgress.child = current;
		current.return = workInProgress;
		return current;
	}
	function markRef(current, workInProgress) {
		var ref = workInProgress.ref;
		if (null === ref) null !== current && null !== current.ref && (workInProgress.flags |= 4194816);
		else {
			if ("function" !== typeof ref && "object" !== typeof ref) throw Error(formatProdErrorMessage(284));
			if (null === current || current.ref !== ref) workInProgress.flags |= 4194816;
		}
	}
	function updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		Component = renderWithHooks(current, workInProgress, Component, nextProps, void 0, renderLanes);
		nextProps = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && nextProps && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, Component, renderLanes);
		return workInProgress.child;
	}
	function replayFunctionComponent(current, workInProgress, nextProps, Component, secondArg, renderLanes) {
		prepareToReadContext(workInProgress);
		workInProgress.updateQueue = null;
		nextProps = renderWithHooksAgain(workInProgress, Component, nextProps, secondArg);
		finishRenderingHooks(current);
		Component = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && Component && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateClassComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		if (null === workInProgress.stateNode) {
			var context = emptyContextObject, contextType = Component.contextType;
			"object" === typeof contextType && null !== contextType && (context = readContext(contextType));
			context = new Component(nextProps, context);
			workInProgress.memoizedState = null !== context.state && void 0 !== context.state ? context.state : null;
			context.updater = classComponentUpdater;
			workInProgress.stateNode = context;
			context._reactInternals = workInProgress;
			context = workInProgress.stateNode;
			context.props = nextProps;
			context.state = workInProgress.memoizedState;
			context.refs = {};
			initializeUpdateQueue(workInProgress);
			contextType = Component.contextType;
			context.context = "object" === typeof contextType && null !== contextType ? readContext(contextType) : emptyContextObject;
			context.state = workInProgress.memoizedState;
			contextType = Component.getDerivedStateFromProps;
			"function" === typeof contextType && (applyDerivedStateFromProps(workInProgress, Component, contextType, nextProps), context.state = workInProgress.memoizedState);
			"function" === typeof Component.getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || (contextType = context.state, "function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount(), contextType !== context.state && classComponentUpdater.enqueueReplaceState(context, context.state, null), processUpdateQueue(workInProgress, nextProps, context, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction(), context.state = workInProgress.memoizedState);
			"function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308);
			nextProps = !0;
		} else if (null === current) {
			context = workInProgress.stateNode;
			var unresolvedOldProps = workInProgress.memoizedProps, oldProps = resolveClassComponentProps(Component, unresolvedOldProps);
			context.props = oldProps;
			var oldContext = context.context, contextType$jscomp$0 = Component.contextType;
			contextType = emptyContextObject;
			"object" === typeof contextType$jscomp$0 && null !== contextType$jscomp$0 && (contextType = readContext(contextType$jscomp$0));
			var getDerivedStateFromProps = Component.getDerivedStateFromProps;
			contextType$jscomp$0 = "function" === typeof getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate;
			unresolvedOldProps = workInProgress.pendingProps !== unresolvedOldProps;
			contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (unresolvedOldProps || oldContext !== contextType) && callComponentWillReceiveProps(workInProgress, context, nextProps, contextType);
			hasForceUpdate = !1;
			var oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			oldContext = workInProgress.memoizedState;
			unresolvedOldProps || oldState !== oldContext || hasForceUpdate ? ("function" === typeof getDerivedStateFromProps && (applyDerivedStateFromProps(workInProgress, Component, getDerivedStateFromProps, nextProps), oldContext = workInProgress.memoizedState), (oldProps = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, oldProps, nextProps, oldState, oldContext, contextType)) ? (contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || ("function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount()), "function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308)) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = oldContext), context.props = nextProps, context.state = oldContext, context.context = contextType, nextProps = oldProps) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), nextProps = !1);
		} else {
			context = workInProgress.stateNode;
			cloneUpdateQueue(current, workInProgress);
			contextType = workInProgress.memoizedProps;
			contextType$jscomp$0 = resolveClassComponentProps(Component, contextType);
			context.props = contextType$jscomp$0;
			getDerivedStateFromProps = workInProgress.pendingProps;
			oldState = context.context;
			oldContext = Component.contextType;
			oldProps = emptyContextObject;
			"object" === typeof oldContext && null !== oldContext && (oldProps = readContext(oldContext));
			unresolvedOldProps = Component.getDerivedStateFromProps;
			(oldContext = "function" === typeof unresolvedOldProps || "function" === typeof context.getSnapshotBeforeUpdate) || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (contextType !== getDerivedStateFromProps || oldState !== oldProps) && callComponentWillReceiveProps(workInProgress, context, nextProps, oldProps);
			hasForceUpdate = !1;
			oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			var newState = workInProgress.memoizedState;
			contextType !== getDerivedStateFromProps || oldState !== newState || hasForceUpdate || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies) ? ("function" === typeof unresolvedOldProps && (applyDerivedStateFromProps(workInProgress, Component, unresolvedOldProps, nextProps), newState = workInProgress.memoizedState), (contextType$jscomp$0 = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, contextType$jscomp$0, nextProps, oldState, newState, oldProps) || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies)) ? (oldContext || "function" !== typeof context.UNSAFE_componentWillUpdate && "function" !== typeof context.componentWillUpdate || ("function" === typeof context.componentWillUpdate && context.componentWillUpdate(nextProps, newState, oldProps), "function" === typeof context.UNSAFE_componentWillUpdate && context.UNSAFE_componentWillUpdate(nextProps, newState, oldProps)), "function" === typeof context.componentDidUpdate && (workInProgress.flags |= 4), "function" === typeof context.getSnapshotBeforeUpdate && (workInProgress.flags |= 1024)) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = newState), context.props = nextProps, context.state = newState, context.context = oldProps, nextProps = contextType$jscomp$0) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), nextProps = !1);
		}
		context = nextProps;
		markRef(current, workInProgress);
		nextProps = 0 !== (workInProgress.flags & 128);
		context || nextProps ? (context = workInProgress.stateNode, Component = nextProps && "function" !== typeof Component.getDerivedStateFromError ? null : context.render(), workInProgress.flags |= 1, null !== current && nextProps ? (workInProgress.child = reconcileChildFibers(workInProgress, current.child, null, renderLanes), workInProgress.child = reconcileChildFibers(workInProgress, null, Component, renderLanes)) : reconcileChildren(current, workInProgress, Component, renderLanes), workInProgress.memoizedState = context.state, current = workInProgress.child) : current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		return current;
	}
	function mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes) {
		resetHydrationState();
		workInProgress.flags |= 256;
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	var SUSPENDED_MARKER = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function mountSuspenseOffscreenState(renderLanes) {
		return {
			baseLanes: renderLanes,
			cachePool: getSuspendedCache()
		};
	}
	function getRemainingWorkInPrimaryTree(current, primaryTreeDidDefer, renderLanes) {
		current = null !== current ? current.childLanes & ~renderLanes : 0;
		primaryTreeDidDefer && (current |= workInProgressDeferredLane);
		return current;
	}
	function updateSuspenseComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, showFallback = !1, didSuspend = 0 !== (workInProgress.flags & 128), JSCompiler_temp;
		(JSCompiler_temp = didSuspend) || (JSCompiler_temp = null !== current && null === current.memoizedState ? !1 : 0 !== (suspenseStackCursor.current & 2));
		JSCompiler_temp && (showFallback = !0, workInProgress.flags &= -129);
		JSCompiler_temp = 0 !== (workInProgress.flags & 32);
		workInProgress.flags &= -33;
		if (null === current) {
			if (isHydrating) {
				showFallback ? pushPrimaryTreeSuspenseHandler(workInProgress) : reuseSuspenseHandlerOnStack();
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" !== current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				isSuspenseInstanceFallback(current) ? workInProgress.lanes = 32 : workInProgress.lanes = 536870912;
				return null;
			}
			didSuspend = nextProps.children;
			nextProps = nextProps.fallback;
			if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = workInProgress.mode, didSuspend = mountWorkInProgressOffscreenFiber({
				mode: "hidden",
				children: didSuspend
			}, showFallback), nextProps = createFiberFromFragment(nextProps, showFallback, renderLanes, null), didSuspend.return = workInProgress, nextProps.return = workInProgress, didSuspend.sibling = nextProps, workInProgress.child = didSuspend, nextProps = workInProgress.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes), nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(null, nextProps);
			pushPrimaryTreeSuspenseHandler(workInProgress);
			return mountSuspensePrimaryChildren(workInProgress, didSuspend);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated$96 = prevState.dehydrated;
			if (null !== dehydrated$96) return updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, JSCompiler_temp, nextProps, dehydrated$96, prevState, renderLanes);
		}
		if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = nextProps.fallback, didSuspend = workInProgress.mode, prevState = current.child, dehydrated$96 = prevState.sibling, nextProps = createWorkInProgress(prevState, {
			mode: "hidden",
			children: nextProps.children
		}), nextProps.subtreeFlags = prevState.subtreeFlags & 1206910976, null !== dehydrated$96 ? showFallback = createWorkInProgress(dehydrated$96, showFallback) : (showFallback = createFiberFromFragment(showFallback, didSuspend, renderLanes, null), showFallback.flags |= 2), showFallback.return = workInProgress, nextProps.return = workInProgress, nextProps.sibling = showFallback, workInProgress.child = nextProps, bailoutOffscreenComponent(null, nextProps), nextProps = workInProgress.child, showFallback = current.child.memoizedState, null === showFallback ? showFallback = mountSuspenseOffscreenState(renderLanes) : (didSuspend = showFallback.cachePool, null !== didSuspend ? (prevState = CacheContext._currentValue, didSuspend = didSuspend.parent !== prevState ? {
			parent: prevState,
			pool: prevState
		} : didSuspend) : didSuspend = getSuspendedCache(), showFallback = {
			baseLanes: showFallback.baseLanes | renderLanes,
			cachePool: didSuspend
		}), nextProps.memoizedState = showFallback, nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(current.child, nextProps);
		pushPrimaryTreeSuspenseHandler(workInProgress);
		renderLanes = current.child;
		current = renderLanes.sibling;
		renderLanes = createWorkInProgress(renderLanes, {
			mode: "visible",
			children: nextProps.children
		});
		renderLanes.return = workInProgress;
		renderLanes.sibling = null;
		null !== current && (JSCompiler_temp = workInProgress.deletions, null === JSCompiler_temp ? (workInProgress.deletions = [current], workInProgress.flags |= 16) : JSCompiler_temp.push(current));
		workInProgress.child = renderLanes;
		workInProgress.memoizedState = null;
		return renderLanes;
	}
	function mountSuspensePrimaryChildren(workInProgress, primaryChildren) {
		primaryChildren = mountWorkInProgressOffscreenFiber({
			mode: "visible",
			children: primaryChildren
		}, workInProgress.mode);
		primaryChildren.return = workInProgress;
		return workInProgress.child = primaryChildren;
	}
	function mountWorkInProgressOffscreenFiber(offscreenProps, mode) {
		offscreenProps = createFiberImplClass(22, offscreenProps, null, mode);
		offscreenProps.lanes = 0;
		return offscreenProps;
	}
	function retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountSuspensePrimaryChildren(workInProgress, workInProgress.pendingProps.children);
		current.flags |= 2;
		workInProgress.memoizedState = null;
		return current;
	}
	function updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, didPrimaryChildrenDefer, nextProps, suspenseInstance, suspenseState, renderLanes) {
		if (didSuspend) {
			if (workInProgress.flags & 256) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags &= -257, retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			if (null !== workInProgress.memoizedState) return reuseSuspenseHandlerOnStack(), workInProgress.child = current.child, workInProgress.flags |= 128, null;
			reuseSuspenseHandlerOnStack();
			suspenseInstance = nextProps.fallback;
			suspenseState = workInProgress.mode;
			nextProps = mountWorkInProgressOffscreenFiber({
				mode: "visible",
				children: nextProps.children
			}, suspenseState);
			suspenseInstance = createFiberFromFragment(suspenseInstance, suspenseState, renderLanes, null);
			suspenseInstance.flags |= 2;
			nextProps.return = workInProgress;
			suspenseInstance.return = workInProgress;
			nextProps.sibling = suspenseInstance;
			workInProgress.child = nextProps;
			reconcileChildFibers(workInProgress, current.child, null, renderLanes);
			nextProps = workInProgress.child;
			nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes);
			nextProps.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
			workInProgress.memoizedState = SUSPENDED_MARKER;
			return bailoutOffscreenComponent(null, nextProps);
		}
		pushPrimaryTreeSuspenseHandler(workInProgress);
		if (isSuspenseInstanceFallback(suspenseInstance)) {
			didPrimaryChildrenDefer = suspenseInstance.nextSibling && suspenseInstance.nextSibling.dataset;
			if (didPrimaryChildrenDefer) var digest = didPrimaryChildrenDefer.dgst;
			didPrimaryChildrenDefer = digest;
			"" !== didPrimaryChildrenDefer && (nextProps = Error(formatProdErrorMessage(419)), nextProps.stack = "", nextProps.digest = didPrimaryChildrenDefer, queueHydrationError({
				value: nextProps,
				source: null,
				stack: null
			}));
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1);
		didPrimaryChildrenDefer = 0 !== (renderLanes & current.childLanes);
		if (didReceiveUpdate || didPrimaryChildrenDefer) {
			if (null !== currentTreeHiddenStackCursor.current) return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			didPrimaryChildrenDefer = workInProgressRoot;
			if (null !== didPrimaryChildrenDefer && (nextProps = getBumpedLaneForHydration(didPrimaryChildrenDefer, renderLanes), 0 !== nextProps && nextProps !== suspenseState.retryLane)) throw suspenseState.retryLane = nextProps, enqueueConcurrentRenderForLane(current, nextProps), scheduleUpdateOnFiber(didPrimaryChildrenDefer, current, nextProps), SelectiveHydrationException;
			isSuspenseInstancePending(suspenseInstance) || renderDidSuspendDelayIfPossible();
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		if (isSuspenseInstancePending(suspenseInstance)) return workInProgress.flags |= 192, workInProgress.child = current.child, null;
		current = suspenseState.treeContext;
		nextHydratableInstance = getNextHydratable(suspenseInstance.nextSibling);
		hydrationParentFiber = workInProgress;
		isHydrating = !0;
		hydrationErrors = null;
		rootOrSingletonContext = !1;
		null !== current && restoreSuspendedTreeContext(workInProgress, current);
		workInProgress = mountSuspensePrimaryChildren(workInProgress, nextProps.children);
		workInProgress.flags |= 134221824;
		return workInProgress;
	}
	function scheduleSuspenseWorkOnFiber(fiber, renderLanes, propagationRoot) {
		fiber.lanes |= renderLanes;
		var alternate = fiber.alternate;
		null !== alternate && (alternate.lanes |= renderLanes);
		scheduleContextWorkOnParentPath(fiber.return, renderLanes, propagationRoot);
	}
	function findLastContentRow(firstChild) {
		for (var lastContentRow = null; null !== firstChild;) {
			var currentRow = firstChild.alternate;
			null !== currentRow && null === findFirstSuspended(currentRow) && (lastContentRow = firstChild);
			firstChild = firstChild.sibling;
		}
		return lastContentRow;
	}
	function initSuspenseListRenderState(workInProgress, isBackwards, tail, lastContentRow, tailMode, treeForkCount) {
		var renderState = workInProgress.memoizedState;
		null === renderState ? workInProgress.memoizedState = {
			isBackwards,
			rendering: null,
			renderingStartTime: 0,
			last: lastContentRow,
			tail,
			tailMode,
			treeForkCount
		} : (renderState.isBackwards = isBackwards, renderState.rendering = null, renderState.renderingStartTime = 0, renderState.last = lastContentRow, renderState.tail = tail, renderState.tailMode = tailMode, renderState.treeForkCount = treeForkCount);
	}
	function reverseChildren(fiber) {
		var row = fiber.child;
		for (fiber.child = null; null !== row;) {
			var nextRow = row.sibling;
			row.sibling = fiber.child;
			fiber.child = row;
			row = nextRow;
		}
	}
	function updateSuspenseListComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, revealOrder = nextProps.revealOrder, tailMode = nextProps.tail;
		nextProps = nextProps.children;
		var suspenseContext = suspenseStackCursor.current;
		if (workInProgress.flags & 128) return pushSuspenseListContext(workInProgress, suspenseContext), null;
		var shouldForceFallback = 0 !== (suspenseContext & 2);
		shouldForceFallback ? (suspenseContext = suspenseContext & 1 | 2, workInProgress.flags |= 128) : suspenseContext &= 1;
		pushSuspenseListContext(workInProgress, suspenseContext);
		"backwards" === revealOrder && null !== current ? (reverseChildren(current), reconcileChildren(current, workInProgress, nextProps, renderLanes), reverseChildren(current)) : reconcileChildren(current, workInProgress, nextProps, renderLanes);
		nextProps = isHydrating ? treeForkCount : 0;
		if (!shouldForceFallback && null !== current && 0 !== (current.flags & 128)) a: for (current = workInProgress.child; null !== current;) {
			if (13 === current.tag) null !== current.memoizedState && scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (19 === current.tag) scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (null !== current.child) {
				current.child.return = current;
				current = current.child;
				continue;
			}
			if (current === workInProgress) break a;
			for (; null === current.sibling;) {
				if (null === current.return || current.return === workInProgress) break a;
				current = current.return;
			}
			current.sibling.return = current.return;
			current = current.sibling;
		}
		switch (revealOrder) {
			case "backwards":
				renderLanes = findLastContentRow(workInProgress.child);
				null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null, reverseChildren(workInProgress));
				initSuspenseListRenderState(workInProgress, !0, revealOrder, null, tailMode, nextProps);
				break;
			case "unstable_legacy-backwards":
				renderLanes = null;
				revealOrder = workInProgress.child;
				for (workInProgress.child = null; null !== revealOrder;) {
					current = revealOrder.alternate;
					if (null !== current && null === findFirstSuspended(current)) {
						workInProgress.child = revealOrder;
						break;
					}
					current = revealOrder.sibling;
					revealOrder.sibling = renderLanes;
					renderLanes = revealOrder;
					revealOrder = current;
				}
				initSuspenseListRenderState(workInProgress, !0, renderLanes, null, tailMode, nextProps);
				break;
			case "together":
				initSuspenseListRenderState(workInProgress, !1, null, null, void 0, nextProps);
				break;
			case "independent":
				workInProgress.memoizedState = null;
				break;
			default: renderLanes = findLastContentRow(workInProgress.child), null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null), initSuspenseListRenderState(workInProgress, !1, revealOrder, renderLanes, tailMode, nextProps);
		}
		return workInProgress.child;
	}
	function updateContextProvider(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		pushProvider(workInProgress, workInProgress.type, newProps.value);
		reconcileChildren(current, workInProgress, newProps.children, renderLanes);
		return workInProgress.child;
	}
	function bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {
		null !== current && (workInProgress.dependencies = current.dependencies);
		workInProgressRootSkippedLanes |= workInProgress.lanes;
		if (0 === (renderLanes & workInProgress.childLanes)) if (null !== current) {
			if (propagateParentContextChanges(current, workInProgress, renderLanes, !1), 0 === (renderLanes & workInProgress.childLanes)) return null;
		} else return null;
		if (null !== current && workInProgress.child !== current.child) throw Error(formatProdErrorMessage(153));
		if (null !== workInProgress.child) {
			current = workInProgress.child;
			renderLanes = createWorkInProgress(current, current.pendingProps);
			workInProgress.child = renderLanes;
			for (renderLanes.return = workInProgress; null !== current.sibling;) current = current.sibling, renderLanes = renderLanes.sibling = createWorkInProgress(current, current.pendingProps), renderLanes.return = workInProgress;
			renderLanes.sibling = null;
		}
		return workInProgress.child;
	}
	function checkScheduledUpdateOrContext(current, renderLanes) {
		if (0 !== (current.lanes & renderLanes)) return !0;
		current = current.dependencies;
		return null !== current && checkIfContextChanged(current) ? !0 : !1;
	}
	function attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes) {
		switch (workInProgress.tag) {
			case 3:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
				resetHydrationState();
				break;
			case 27:
			case 5:
				pushHostContext(workInProgress);
				break;
			case 4:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				break;
			case 10:
				pushProvider(workInProgress, workInProgress.type, workInProgress.memoizedProps.value);
				break;
			case 31:
				if (null !== workInProgress.memoizedState) return workInProgress.flags |= 128, pushDehydratedActivitySuspenseHandler(workInProgress), null;
				break;
			case 13:
				var state$108 = workInProgress.memoizedState;
				if (null !== state$108) {
					if (null !== state$108.dehydrated) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags |= 128, null;
					state$108 = propagateParentContextChanges(current, workInProgress, renderLanes, !1);
					var primaryChildLanes = workInProgress.child.childLanes;
					if (state$108 || 0 !== (renderLanes & primaryChildLanes)) return updateSuspenseComponent(current, workInProgress, renderLanes);
					pushPrimaryTreeSuspenseHandler(workInProgress);
					current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
					return null !== current ? current.sibling : null;
				}
				pushPrimaryTreeSuspenseHandler(workInProgress);
				break;
			case 19:
				if (workInProgress.flags & 128) return updateSuspenseListComponent(current, workInProgress, renderLanes);
				primaryChildLanes = 0 !== (current.flags & 128);
				state$108 = 0 !== (renderLanes & workInProgress.childLanes);
				state$108 || (propagateParentContextChanges(current, workInProgress, renderLanes, !1), state$108 = 0 !== (renderLanes & workInProgress.childLanes));
				if (primaryChildLanes) {
					if (state$108) return updateSuspenseListComponent(current, workInProgress, renderLanes);
					workInProgress.flags |= 128;
				}
				primaryChildLanes = workInProgress.memoizedState;
				null !== primaryChildLanes && (primaryChildLanes.rendering = null, primaryChildLanes.tail = null, primaryChildLanes.lastEffect = null);
				pushSuspenseListContext(workInProgress, suspenseStackCursor.current);
				if (state$108) break;
				else return null;
			case 22: return workInProgress.lanes = 0, updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
		}
		return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
	}
	function beginWork(current, workInProgress, renderLanes) {
		if (null !== current) if (current.memoizedProps !== workInProgress.pendingProps) didReceiveUpdate = !0;
		else {
			if (!checkScheduledUpdateOrContext(current, renderLanes) && 0 === (workInProgress.flags & 128)) return didReceiveUpdate = !1, attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes);
			didReceiveUpdate = 0 !== (current.flags & 131072) ? !0 : !1;
		}
		else didReceiveUpdate = !1, isHydrating && 0 !== (workInProgress.flags & 1048576) && pushTreeId(workInProgress, treeForkCount, workInProgress.index);
		workInProgress.lanes = 0;
		switch (workInProgress.tag) {
			case 16:
				a: {
					var props = workInProgress.pendingProps;
					current = resolveLazy(workInProgress.elementType);
					workInProgress.type = current;
					if ("function" === typeof current) shouldConstruct(current) ? (props = resolveClassComponentProps(current, props), workInProgress.tag = 1, workInProgress = updateClassComponent(null, workInProgress, current, props, renderLanes)) : (workInProgress.tag = 0, workInProgress = updateFunctionComponent(null, workInProgress, current, props, renderLanes));
					else {
						if (void 0 !== current && null !== current) {
							var $$typeof = current.$$typeof;
							if ($$typeof === REACT_FORWARD_REF_TYPE) {
								workInProgress.tag = 11;
								workInProgress = updateForwardRef(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_MEMO_TYPE) {
								workInProgress.tag = 14;
								workInProgress = updateMemoComponent(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_CONTEXT_TYPE) {
								workInProgress.tag = 10;
								workInProgress.type = current;
								workInProgress = updateContextProvider(null, workInProgress, renderLanes);
								break a;
							}
						}
						workInProgress = getComponentNameFromType(current) || current;
						throw Error(formatProdErrorMessage(306, workInProgress, ""));
					}
				}
				return workInProgress;
			case 0: return updateFunctionComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 1: return props = workInProgress.type, $$typeof = resolveClassComponentProps(props, workInProgress.pendingProps), updateClassComponent(current, workInProgress, props, $$typeof, renderLanes);
			case 3:
				a: {
					pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
					if (null === current) throw Error(formatProdErrorMessage(387));
					props = workInProgress.pendingProps;
					var prevState = workInProgress.memoizedState;
					$$typeof = prevState.element;
					cloneUpdateQueue(current, workInProgress);
					processUpdateQueue(workInProgress, props, null, renderLanes);
					var nextState = workInProgress.memoizedState;
					props = nextState.cache;
					pushProvider(workInProgress, CacheContext, props);
					props !== prevState.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0);
					suspendIfUpdateReadFromEntangledAsyncAction();
					props = nextState.element;
					if (prevState.isDehydrated) if (prevState = {
						element: props,
						isDehydrated: !1,
						cache: nextState.cache
					}, workInProgress.updateQueue.baseState = prevState, workInProgress.memoizedState = prevState, workInProgress.flags & 256) {
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else if (props !== $$typeof) {
						$$typeof = createCapturedValueAtFiber(Error(formatProdErrorMessage(424)), workInProgress);
						queueHydrationError($$typeof);
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else {
						current = workInProgress.stateNode.containerInfo;
						switch (current.nodeType) {
							case 9:
								current = current.body;
								break;
							default: current = "HTML" === current.nodeName ? current.ownerDocument.body : current;
						}
						nextHydratableInstance = getNextHydratable(current.firstChild);
						hydrationParentFiber = workInProgress;
						isHydrating = !0;
						hydrationErrors = null;
						rootOrSingletonContext = !0;
						renderLanes = mountChildFibers(workInProgress, null, props, renderLanes);
						for (workInProgress.child = renderLanes; renderLanes;) renderLanes.flags = renderLanes.flags & -3 | 134221824, renderLanes = renderLanes.sibling;
					}
					else {
						resetHydrationState();
						if (props === $$typeof) {
							workInProgress = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
							break a;
						}
						reconcileChildren(current, workInProgress, props, renderLanes);
					}
					workInProgress = workInProgress.child;
				}
				return workInProgress;
			case 26: return markRef(current, workInProgress), null === current ? (renderLanes = getResource(workInProgress.type, null, workInProgress.pendingProps, null)) ? workInProgress.memoizedState = renderLanes : isHydrating || (workInProgress.stateNode = createHoistableInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current, workInProgress)) : workInProgress.memoizedState = getResource(workInProgress.type, current.memoizedProps, workInProgress.pendingProps, current.memoizedState), null;
			case 27: return pushHostContext(workInProgress), null === current && isHydrating && (props = workInProgress.stateNode = resolveSingletonInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current), hydrationParentFiber = workInProgress, rootOrSingletonContext = !0, $$typeof = nextHydratableInstance, isSingletonScope(workInProgress.type) ? (previousHydratableOnEnteringScopedSingleton = $$typeof, nextHydratableInstance = getNextHydratable(props.firstChild)) : nextHydratableInstance = $$typeof), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), markRef(current, workInProgress), null === current && (workInProgress.flags |= 4194304), workInProgress.child;
			case 5:
				if (null === current && isHydrating) {
					if ($$typeof = props = nextHydratableInstance) props = canHydrateInstance(props, workInProgress.type, workInProgress.pendingProps, rootOrSingletonContext), null !== props ? (workInProgress.stateNode = props, hydrationParentFiber = workInProgress, nextHydratableInstance = getNextHydratable(props.firstChild), rootOrSingletonContext = !1, $$typeof = !0) : $$typeof = !1;
					$$typeof || throwOnHydrationMismatch(workInProgress);
				}
				pushHostContext(workInProgress);
				$$typeof = workInProgress.type;
				prevState = workInProgress.pendingProps;
				nextState = null !== current ? current.memoizedProps : null;
				props = prevState.children;
				shouldSetTextContent($$typeof, prevState) ? props = null : null !== nextState && shouldSetTextContent($$typeof, nextState) && (workInProgress.flags |= 32);
				null !== workInProgress.memoizedState && ($$typeof = renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, renderLanes), HostTransitionContext._currentValue = $$typeof);
				markRef(current, workInProgress);
				reconcileChildren(current, workInProgress, props, renderLanes);
				return workInProgress.child;
			case 6:
				if (null === current && isHydrating) {
					if (current = renderLanes = nextHydratableInstance) renderLanes = canHydrateTextInstance(renderLanes, workInProgress.pendingProps, rootOrSingletonContext), null !== renderLanes ? (workInProgress.stateNode = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null, current = !0) : current = !1;
					current || throwOnHydrationMismatch(workInProgress);
				}
				return null;
			case 13: return updateSuspenseComponent(current, workInProgress, renderLanes);
			case 4: return pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo), props = workInProgress.pendingProps, null === current ? workInProgress.child = reconcileChildFibers(workInProgress, null, props, renderLanes) : reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 11: return updateForwardRef(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 7: return props = workInProgress.pendingProps, markRef(current, workInProgress), reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 8: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 12: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 10: return updateContextProvider(current, workInProgress, renderLanes);
			case 9: return $$typeof = workInProgress.type._context, props = workInProgress.pendingProps.children, prepareToReadContext(workInProgress), $$typeof = readContext($$typeof), props = props($$typeof), workInProgress.flags |= 1, reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 14: return updateMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 15: return updateSimpleMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 19: return updateSuspenseListComponent(current, workInProgress, renderLanes);
			case 31: return updateActivityComponent(current, workInProgress, renderLanes);
			case 22: return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: return prepareToReadContext(workInProgress), props = readContext(CacheContext), null === current ? ($$typeof = peekCacheFromPool(), null === $$typeof && ($$typeof = workInProgressRoot, prevState = createCache(), $$typeof.pooledCache = prevState, prevState.refCount++, null !== prevState && ($$typeof.pooledCacheLanes |= renderLanes), $$typeof = prevState), workInProgress.memoizedState = {
				parent: props,
				cache: $$typeof
			}, initializeUpdateQueue(workInProgress), pushProvider(workInProgress, CacheContext, $$typeof)) : (0 !== (current.lanes & renderLanes) && (cloneUpdateQueue(current, workInProgress), processUpdateQueue(workInProgress, null, null, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction()), $$typeof = current.memoizedState, prevState = workInProgress.memoizedState, $$typeof.parent !== props ? ($$typeof = {
				parent: props,
				cache: props
			}, workInProgress.memoizedState = $$typeof, 0 === workInProgress.lanes && (workInProgress.memoizedState = workInProgress.updateQueue.baseState = $$typeof), pushProvider(workInProgress, CacheContext, props)) : (props = prevState.cache, pushProvider(workInProgress, CacheContext, props), props !== $$typeof.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0))), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 30: return null === workInProgress.stateNode && (workInProgress.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), props = workInProgress.pendingProps, null != props.name && "auto" !== props.name ? workInProgress.flags |= null === current ? 18882560 : 18874368 : isHydrating && pushMaterializedTreeId(workInProgress), null !== current && current.memoizedProps.name !== props.name ? workInProgress.flags |= 4194816 : markRef(current, workInProgress), reconcileChildren(current, workInProgress, props.children, renderLanes), workInProgress.child;
			case 29: throw workInProgress.pendingProps;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function markUpdate(workInProgress) {
		workInProgress.flags |= 4;
	}
	function preloadInstanceAndSuspendIfNeeded(workInProgress, type, oldProps, newProps, renderLanes) {
		var JSCompiler_temp;
		if (JSCompiler_temp = 0 !== (workInProgress.mode & 32)) JSCompiler_temp = null === oldProps ? maySuspendCommit(type, newProps) : maySuspendCommit(type, newProps) && (newProps.src !== oldProps.src || newProps.srcSet !== oldProps.srcSet);
		if (JSCompiler_temp) {
			if (workInProgress.flags |= 16777216, (renderLanes & 335544128) === renderLanes) if (workInProgress.stateNode.complete) workInProgress.flags |= 8192;
			else if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
			else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
		} else workInProgress.flags &= -16777217;
	}
	function preloadResourceAndSuspendIfNeeded(workInProgress, resource) {
		if ("stylesheet" !== resource.type || 0 !== (resource.state.loading & 4)) workInProgress.flags &= -16777217;
		else if (workInProgress.flags |= 16777216, !preloadResource(resource)) if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
		else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
	}
	function scheduleRetryEffect(workInProgress, retryQueue) {
		null !== retryQueue && (workInProgress.flags |= 4);
		workInProgress.flags & 16384 && (retryQueue = 22 !== workInProgress.tag ? claimNextRetryLane() : 536870912, workInProgress.lanes |= retryQueue, workInProgressSuspendedRetryLanes |= retryQueue);
	}
	function cutOffTailIfNeeded(renderState, hasRenderedATailFallback) {
		if (!isHydrating) switch (renderState.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var tailNode = renderState.tail, lastTailNode = null; null !== tailNode;) null !== tailNode.alternate && (lastTailNode = tailNode), tailNode = tailNode.sibling;
				null === lastTailNode ? hasRenderedATailFallback || null === renderState.tail ? renderState.tail = null : renderState.tail.sibling = null : lastTailNode.sibling = null;
				break;
			default:
				hasRenderedATailFallback = renderState.tail;
				for (tailNode = null; null !== hasRenderedATailFallback;) null !== hasRenderedATailFallback.alternate && (tailNode = hasRenderedATailFallback), hasRenderedATailFallback = hasRenderedATailFallback.sibling;
				null === tailNode ? renderState.tail = null : tailNode.sibling = null;
		}
	}
	function bubbleProperties(completedWork) {
		var didBailout = null !== completedWork.alternate && completedWork.alternate.child === completedWork.child, newChildLanes = 0, subtreeFlags = 0;
		if (didBailout) for (var child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags & 1206910976, subtreeFlags |= child$113.flags & 1206910976, child$113.return = completedWork, child$113 = child$113.sibling;
		else for (child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags, subtreeFlags |= child$113.flags, child$113.return = completedWork, child$113 = child$113.sibling;
		completedWork.subtreeFlags |= subtreeFlags;
		completedWork.childLanes = newChildLanes;
		return didBailout;
	}
	function completeWork(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return bubbleProperties(workInProgress), null;
			case 1: return bubbleProperties(workInProgress), null;
			case 3:
				renderLanes = workInProgress.stateNode;
				newProps = null;
				null !== current && (newProps = current.memoizedState.cache);
				workInProgress.memoizedState.cache !== newProps && (workInProgress.flags |= 2048);
				popProvider(CacheContext);
				popHostContainer();
				renderLanes.pendingContext && (renderLanes.context = renderLanes.pendingContext, renderLanes.pendingContext = null);
				if (null === current || null === current.child) popHydrationState(workInProgress) ? markUpdate(workInProgress) : null === current || current.memoizedState.isDehydrated && 0 === (workInProgress.flags & 256) || (workInProgress.flags |= 1024, upgradeHydrationErrorsToRecoverable());
				bubbleProperties(workInProgress);
				return null;
			case 26:
				var type = workInProgress.type, nextResource = workInProgress.memoizedState;
				null === current ? (markUpdate(workInProgress), null !== nextResource ? (bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, null, newProps, renderLanes))) : nextResource ? nextResource !== current.memoizedState ? (markUpdate(workInProgress), bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), workInProgress.flags &= -16777217) : (current = current.memoizedProps, current !== newProps && markUpdate(workInProgress), bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, current, newProps, renderLanes));
				return null;
			case 27:
				popHostContext(workInProgress);
				renderLanes = rootInstanceStackCursor.current;
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					current = contextStackCursor.current;
					popHydrationState(workInProgress) ? prepareToHydrateHostInstance(workInProgress, current) : (current = resolveSingletonInstance(type, newProps, renderLanes), workInProgress.stateNode = current, markUpdate(workInProgress));
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				return null;
			case 5:
				popHostContext(workInProgress);
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					nextResource = contextStackCursor.current;
					if (popHydrationState(workInProgress)) prepareToHydrateHostInstance(workInProgress, nextResource);
					else {
						var ownerDocument = getOwnerDocumentFromRootContainer(rootInstanceStackCursor.current);
						switch (nextResource) {
							case 1:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
								break;
							case 2:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
								break;
							default: switch (type) {
								case "svg":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
									break;
								case "math":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
									break;
								case "script":
									nextResource = ownerDocument.createElement("div");
									nextResource.innerHTML = "<script><\/script>";
									nextResource = nextResource.removeChild(nextResource.firstChild);
									break;
								case "select":
									nextResource = "string" === typeof newProps.is ? ownerDocument.createElement("select", { is: newProps.is }) : ownerDocument.createElement("select");
									newProps.multiple ? nextResource.multiple = !0 : newProps.size && (nextResource.size = newProps.size);
									break;
								default: nextResource = "string" === typeof newProps.is ? ownerDocument.createElement(type, { is: newProps.is }) : ownerDocument.createElement(type);
							}
						}
						nextResource[internalInstanceKey] = workInProgress;
						nextResource[internalPropsKey] = newProps;
						a: for (ownerDocument = workInProgress.child; null !== ownerDocument;) {
							if (5 === ownerDocument.tag || 6 === ownerDocument.tag) nextResource.appendChild(ownerDocument.stateNode);
							else if (4 !== ownerDocument.tag && 27 !== ownerDocument.tag && null !== ownerDocument.child) {
								ownerDocument.child.return = ownerDocument;
								ownerDocument = ownerDocument.child;
								continue;
							}
							if (ownerDocument === workInProgress) break a;
							for (; null === ownerDocument.sibling;) {
								if (null === ownerDocument.return || ownerDocument.return === workInProgress) break a;
								ownerDocument = ownerDocument.return;
							}
							ownerDocument.sibling.return = ownerDocument.return;
							ownerDocument = ownerDocument.sibling;
						}
						workInProgress.stateNode = nextResource;
						a: switch (setInitialProperties(nextResource, type, newProps), type) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								newProps = !!newProps.autoFocus;
								break a;
							case "img":
								newProps = !0;
								break a;
							default: newProps = !1;
						}
						newProps && markUpdate(workInProgress);
					}
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				preloadInstanceAndSuspendIfNeeded(workInProgress, workInProgress.type, null === current ? null : current.memoizedProps, workInProgress.pendingProps, renderLanes);
				return null;
			case 6:
				if (current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if ("string" !== typeof newProps && null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
					current = rootInstanceStackCursor.current;
					if (popHydrationState(workInProgress)) {
						current = workInProgress.stateNode;
						renderLanes = workInProgress.memoizedProps;
						newProps = null;
						type = hydrationParentFiber;
						if (null !== type) switch (type.tag) {
							case 27:
							case 5: newProps = type.memoizedProps;
						}
						current[internalInstanceKey] = workInProgress;
						current = current.nodeValue === renderLanes || null !== newProps && !0 === newProps.suppressHydrationWarning || checkForUnmatchedText(current.nodeValue, renderLanes) ? !0 : !1;
						current || throwOnHydrationMismatch(workInProgress, !0);
					} else current = getOwnerDocumentFromRootContainer(current).createTextNode(newProps), current[internalInstanceKey] = workInProgress, workInProgress.stateNode = current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 31:
				renderLanes = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState) {
					newProps = popHydrationState(workInProgress);
					if (null !== renderLanes) {
						if (null === current) {
							if (!newProps) throw Error(formatProdErrorMessage(318));
							current = workInProgress.memoizedState;
							current = null !== current ? current.dehydrated : null;
							if (!current) throw Error(formatProdErrorMessage(557));
							current[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						current = !1;
					} else renderLanes = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = renderLanes), current = !0;
					if (!current) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
					if (0 !== (workInProgress.flags & 128)) throw Error(formatProdErrorMessage(558));
				}
				bubbleProperties(workInProgress);
				return null;
			case 13:
				newProps = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState && null !== current.memoizedState.dehydrated) {
					type = popHydrationState(workInProgress);
					if (null !== newProps && null !== newProps.dehydrated) {
						if (null === current) {
							if (!type) throw Error(formatProdErrorMessage(318));
							type = workInProgress.memoizedState;
							type = null !== type ? type.dehydrated : null;
							if (!type) throw Error(formatProdErrorMessage(317));
							type[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						type = !1;
					} else type = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = type), type = !0;
					if (!type) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
				}
				popSuspenseHandler(workInProgress);
				if (0 !== (workInProgress.flags & 128)) return workInProgress.lanes = renderLanes, workInProgress;
				renderLanes = null !== newProps;
				current = null !== current && null !== current.memoizedState;
				renderLanes && (newProps = workInProgress.child, type = null, null !== newProps.alternate && null !== newProps.alternate.memoizedState && null !== newProps.alternate.memoizedState.cachePool && (type = newProps.alternate.memoizedState.cachePool.pool), nextResource = null, null !== newProps.memoizedState && null !== newProps.memoizedState.cachePool && (nextResource = newProps.memoizedState.cachePool.pool), nextResource !== type && (newProps.flags |= 2048));
				renderLanes !== current && renderLanes && (workInProgress.child.flags |= 8192);
				scheduleRetryEffect(workInProgress, workInProgress.updateQueue);
				bubbleProperties(workInProgress);
				return null;
			case 4: return popHostContainer(), null === current && listenToAllSupportedEvents(workInProgress.stateNode.containerInfo), workInProgress.flags |= 67108864, bubbleProperties(workInProgress), null;
			case 10: return popProvider(workInProgress.type), bubbleProperties(workInProgress), null;
			case 19:
				popSuspenseListContext(workInProgress);
				newProps = workInProgress.memoizedState;
				if (null === newProps) return bubbleProperties(workInProgress), null;
				type = 0 !== (workInProgress.flags & 128);
				nextResource = newProps.rendering;
				if (null === nextResource) if (type) cutOffTailIfNeeded(newProps, !1);
				else {
					if (0 !== workInProgressRootExitStatus || null !== current && 0 !== (current.flags & 128)) for (current = workInProgress.child; null !== current;) {
						nextResource = findFirstSuspended(current);
						if (null !== nextResource) {
							workInProgress.flags |= 128;
							cutOffTailIfNeeded(newProps, !1);
							current = nextResource.updateQueue;
							workInProgress.updateQueue = current;
							scheduleRetryEffect(workInProgress, current);
							workInProgress.subtreeFlags = 0;
							current = renderLanes;
							for (renderLanes = workInProgress.child; null !== renderLanes;) resetWorkInProgress(renderLanes, current), renderLanes = renderLanes.sibling;
							pushSuspenseListContext(workInProgress, suspenseStackCursor.current & 1 | 2);
							isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
							return workInProgress.child;
						}
						current = current.sibling;
					}
					null !== newProps.tail && now() > workInProgressRootRenderTargetTime && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
				}
				else {
					if (!type) if (current = findFirstSuspended(nextResource), null !== current) {
						if (workInProgress.flags |= 128, type = !0, current = current.updateQueue, workInProgress.updateQueue = current, scheduleRetryEffect(workInProgress, current), cutOffTailIfNeeded(newProps, !0), null === newProps.tail && "collapsed" !== newProps.tailMode && "visible" !== newProps.tailMode && !nextResource.alternate && !isHydrating) return bubbleProperties(workInProgress), null;
					} else 2 * now() - newProps.renderingStartTime > workInProgressRootRenderTargetTime && 536870912 !== renderLanes && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
					newProps.isBackwards ? (nextResource.sibling = workInProgress.child, workInProgress.child = nextResource) : (current = newProps.last, null !== current ? current.sibling = nextResource : workInProgress.child = nextResource, newProps.last = nextResource);
				}
				if (null !== newProps.tail) {
					current = newProps.tail;
					a: {
						for (renderLanes = current; null !== renderLanes;) {
							if (null !== renderLanes.alternate) {
								renderLanes = !1;
								break a;
							}
							renderLanes = renderLanes.sibling;
						}
						renderLanes = !0;
					}
					newProps.rendering = current;
					newProps.tail = current.sibling;
					newProps.renderingStartTime = now();
					current.sibling = null;
					nextResource = suspenseStackCursor.current;
					nextResource = type ? nextResource & 1 | 2 : nextResource & 1;
					"visible" === newProps.tailMode || "collapsed" === newProps.tailMode || !renderLanes || isHydrating ? pushSuspenseListContext(workInProgress, nextResource) : (renderLanes = nextResource, push(suspenseHandlerStackCursor, workInProgress), push(suspenseStackCursor, renderLanes), null === shellBoundary && (shellBoundary = workInProgress));
					isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
					return current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), newProps = null !== workInProgress.memoizedState, null !== current ? null !== current.memoizedState !== newProps && (workInProgress.flags |= 8192) : newProps && (workInProgress.flags |= 8192), newProps ? 0 !== (renderLanes & 536870912) && 0 === (workInProgress.flags & 128) && (bubbleProperties(workInProgress), workInProgress.subtreeFlags & 6 && (workInProgress.flags |= 8192)) : bubbleProperties(workInProgress), renderLanes = workInProgress.updateQueue, null !== renderLanes && scheduleRetryEffect(workInProgress, renderLanes.retryQueue), renderLanes = null, null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (renderLanes = current.memoizedState.cachePool.pool), newProps = null, null !== workInProgress.memoizedState && null !== workInProgress.memoizedState.cachePool && (newProps = workInProgress.memoizedState.cachePool.pool), newProps !== renderLanes && (workInProgress.flags |= 2048), null !== current && pop(resumedCache), null;
			case 24: return renderLanes = null, null !== current && (renderLanes = current.memoizedState.cache), workInProgress.memoizedState.cache !== renderLanes && (workInProgress.flags |= 2048), popProvider(CacheContext), bubbleProperties(workInProgress), null;
			case 25: return null;
			case 30: return workInProgress.flags |= 33554432, bubbleProperties(workInProgress), null;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function unwindWork(current, workInProgress) {
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 1: return current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 3: return popProvider(CacheContext), popHostContainer(), current = workInProgress.flags, 0 !== (current & 65536) && 0 === (current & 128) ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 26:
			case 27:
			case 5: return popHostContext(workInProgress), null;
			case 31:
				if (null !== workInProgress.memoizedState) {
					popSuspenseHandler(workInProgress);
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 13:
				popSuspenseHandler(workInProgress);
				current = workInProgress.memoizedState;
				if (null !== current && null !== current.dehydrated) {
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 19: return popSuspenseListContext(workInProgress), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, current = workInProgress.memoizedState, null !== current && (current.rendering = null, current.tail = null), workInProgress.flags |= 4, workInProgress) : null;
			case 4: return popHostContainer(), null;
			case 10: return popProvider(workInProgress.type), null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), null !== current && pop(resumedCache), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 24: return popProvider(CacheContext), null;
			case 25: return null;
			default: return null;
		}
	}
	function unwindInterruptedWork(current, interruptedWork) {
		popTreeContext(interruptedWork);
		switch (interruptedWork.tag) {
			case 3:
				popProvider(CacheContext);
				popHostContainer();
				break;
			case 26:
			case 27:
			case 5:
				popHostContext(interruptedWork);
				break;
			case 4:
				popHostContainer();
				break;
			case 31:
				null !== interruptedWork.memoizedState && popSuspenseHandler(interruptedWork);
				break;
			case 13:
				popSuspenseHandler(interruptedWork);
				break;
			case 19:
				popSuspenseListContext(interruptedWork);
				break;
			case 10:
				popProvider(interruptedWork.type);
				break;
			case 22:
			case 23:
				popSuspenseHandler(interruptedWork);
				popHiddenContext();
				null !== current && pop(resumedCache);
				break;
			case 24: popProvider(CacheContext);
		}
	}
	function commitHookEffectListMount(flags, finishedWork) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						lastEffect = void 0;
						var create = updateQueue.create, inst = updateQueue.inst;
						lastEffect = create();
						inst.destroy = lastEffect;
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHookEffectListUnmount(flags, finishedWork, nearestMountedAncestor$jscomp$0) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						var inst = updateQueue.inst, destroy = inst.destroy;
						if (void 0 !== destroy) {
							inst.destroy = void 0;
							lastEffect = finishedWork;
							var nearestMountedAncestor = nearestMountedAncestor$jscomp$0, destroy_ = destroy;
							try {
								destroy_();
							} catch (error) {
								captureCommitPhaseError(lastEffect, nearestMountedAncestor, error);
							}
						}
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitClassCallbacks(finishedWork) {
		var updateQueue = finishedWork.updateQueue;
		if (null !== updateQueue) {
			var instance = finishedWork.stateNode;
			try {
				commitCallbacks(updateQueue, instance);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function safelyCallComponentWillUnmount(current, nearestMountedAncestor, instance) {
		instance.props = resolveClassComponentProps(current.type, current.memoizedProps);
		instance.state = current.memoizedState;
		try {
			instance.componentWillUnmount();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyAttachRef(current, nearestMountedAncestor) {
		try {
			var ref = current.ref;
			if (null !== ref) {
				switch (current.tag) {
					case 26:
					case 27:
					case 5:
						var instanceToUse = current.stateNode;
						break;
					case 30:
						var instance = current.stateNode, name = getViewTransitionName(current.memoizedProps, instance);
						if (null === instance.ref || instance.ref.name !== name) instance.ref = createViewTransitionInstance(name);
						instanceToUse = instance.ref;
						break;
					case 7:
						if (null === current.stateNode) {
							var fragmentInstance = new FragmentInstance(current);
							traverseVisibleInstancesAndTextInstances(current.child, !1, addFragmentHandleToFiber, fragmentInstance, void 0, void 0);
							current.stateNode = fragmentInstance;
						}
						instanceToUse = current.stateNode;
						break;
					default: instanceToUse = current.stateNode;
				}
				"function" === typeof ref ? current.refCleanup = ref(instanceToUse) : ref.current = instanceToUse;
			}
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyDetachRef(current, nearestMountedAncestor) {
		var ref = current.ref, refCleanup = current.refCleanup;
		if (null !== ref) if ("function" === typeof refCleanup) try {
			refCleanup();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		} finally {
			current.refCleanup = null, current = current.alternate, null != current && (current.refCleanup = null);
		}
		else if ("function" === typeof ref) try {
			ref(null);
		} catch (error$148) {
			captureCommitPhaseError(current, nearestMountedAncestor, error$148);
		}
		else ref.current = null;
	}
	function commitNewChildToFragmentInstances(fiber, parentFragmentInstances) {
		if ((5 === fiber.tag || 27 === fiber.tag || 6 === fiber.tag) && null === fiber.alternate && null !== parentFragmentInstances) for (var i = 0; i < parentFragmentInstances.length; i++) commitNewChildToFragmentInstance(fiber.stateNode, parentFragmentInstances[i]);
	}
	function commitFragmentInstanceInsertionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && commitNewChildToFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function commitFragmentInstanceDeletionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && deleteChildFromFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function isFragmentInstanceHostBoundary(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 27 === fiber.tag;
	}
	function isFragmentInstanceParent(fiber) {
		return fiber && 7 === fiber.tag && null !== fiber.stateNode;
	}
	function commitHostMount(finishedWork) {
		var type = finishedWork.type, props = finishedWork.memoizedProps, instance = finishedWork.stateNode;
		try {
			a: switch (type) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					props.autoFocus && instance.focus();
					break a;
				case "img": props.src ? instance.src = props.src : props.srcSet && (instance.srcset = props.srcSet);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHostUpdate(finishedWork, newProps, oldProps) {
		try {
			var domElement = finishedWork.stateNode;
			updateProperties(domElement, finishedWork.type, oldProps, newProps);
			domElement[internalPropsKey] = newProps;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function isHostParent(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 26 === fiber.tag || 27 === fiber.tag && isSingletonScope(fiber.type) || 4 === fiber.tag;
	}
	function getHostSibling(fiber) {
		a: for (;;) {
			for (; null === fiber.sibling;) {
				if (null === fiber.return || isHostParent(fiber.return)) return null;
				fiber = fiber.return;
			}
			fiber.sibling.return = fiber.return;
			for (fiber = fiber.sibling; 5 !== fiber.tag && 6 !== fiber.tag && 18 !== fiber.tag;) {
				if (27 === fiber.tag && isSingletonScope(fiber.type)) continue a;
				if (fiber.flags & 2) continue a;
				if (null === fiber.child || 4 === fiber.tag) continue a;
				else fiber.child.return = fiber, fiber = fiber.child;
			}
			if (!(fiber.flags & 2)) return fiber.stateNode;
		}
	}
	function insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? (9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent).insertBefore(tag, before) : (before = 9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent, before.appendChild(tag), parent = parent._reactRootContainer, null !== parent && void 0 !== parent || null !== before.onclick || (before.onclick = noop$1)), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode, before = null)), node = node.child, null !== node)) for (insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? parent.insertBefore(tag, before) : parent.appendChild(tag), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode)), node = node.child, null !== node)) for (insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function commitHostSingletonAcquisition(finishedWork) {
		var singleton = finishedWork.stateNode, props = finishedWork.memoizedProps;
		try {
			for (var type = finishedWork.type, attributes = singleton.attributes; attributes.length;) singleton.removeAttributeNode(attributes[0]);
			setInitialProperties(singleton, type, props);
			singleton[internalInstanceKey] = finishedWork;
			singleton[internalPropsKey] = props;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	var shouldStartViewTransition = !1;
	var appearingViewTransitions = null;
	function trackEnterViewTransitions(placement) {
		if (30 === placement.tag || 0 !== (placement.subtreeFlags & 33554432)) shouldStartViewTransition = !0;
	}
	var viewTransitionCancelableChildren = null;
	function pushViewTransitionCancelableScope() {
		var prevChildren = viewTransitionCancelableChildren;
		viewTransitionCancelableChildren = null;
		return prevChildren;
	}
	var viewTransitionHostInstanceIdx = 0;
	function applyViewTransitionToHostInstances(fiber, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		viewTransitionHostInstanceIdx = 0;
		return applyViewTransitionToHostInstancesRecursive(fiber.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
	}
	function applyViewTransitionToHostInstancesRecursive(child, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== collectMeasurements) {
					var measurement = measureInstance(instance);
					collectMeasurements.push(measurement);
					measurement.view && (inViewport = !0);
				} else inViewport || measureInstance(instance).view && (inViewport = !0);
				shouldStartViewTransition = !0;
				applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? name : name + "_" + viewTransitionHostInstanceIdx, className);
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function restoreViewTransitionOnHostInstances(child, stopAtNestedViewTransitions) {
		for (; null !== child;) {
			if (5 === child.tag) restoreViewTransitionName(child.stateNode, child.memoizedProps);
			else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || restoreViewTransitionOnHostInstances(child.child, stopAtNestedViewTransitions);
			child = child.sibling;
		}
	}
	function commitAppearingPairViewTransitions(placement) {
		if (0 !== (placement.subtreeFlags & 18874368)) for (placement = placement.child; null !== placement;) {
			if (22 !== placement.tag || null === placement.memoizedState) {
				if (commitAppearingPairViewTransitions(placement), 30 === placement.tag && 0 !== (placement.flags & 18874368) && placement.stateNode.paired) {
					var props = placement.memoizedProps;
					if (null == props.name || "auto" === props.name) throw Error(formatProdErrorMessage(544));
					var name = props.name;
					props = getViewTransitionClassName(props.default, props.share);
					"none" !== props && (applyViewTransitionToHostInstances(placement, name, props, null, !1) || restoreViewTransitionOnHostInstances(placement.child, !1));
				}
			}
			placement = placement.sibling;
		}
	}
	function commitEnterViewTransitions(placement, gesture) {
		if (30 === placement.tag) {
			var state = placement.stateNode, props = placement.memoizedProps, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, state.paired ? props.share : props.enter);
			"none" !== className ? applyViewTransitionToHostInstances(placement, name, className, null, !1) ? (commitAppearingPairViewTransitions(placement), state.paired || gesture || scheduleViewTransitionEvent(placement, props.onEnter)) : restoreViewTransitionOnHostInstances(placement.child, !1) : commitAppearingPairViewTransitions(placement);
		} else if (0 !== (placement.subtreeFlags & 33554432)) for (placement = placement.child; null !== placement;) commitEnterViewTransitions(placement, gesture), placement = placement.sibling;
		else commitAppearingPairViewTransitions(placement);
	}
	function commitDeletedPairViewTransitions(deletion) {
		if (null !== appearingViewTransitions && 0 !== appearingViewTransitions.size) {
			var pairs = appearingViewTransitions;
			if (0 !== (deletion.subtreeFlags & 18874368)) for (deletion = deletion.child; null !== deletion;) {
				if (22 !== deletion.tag || null === deletion.memoizedState) {
					if (30 === deletion.tag && 0 !== (deletion.flags & 18874368)) {
						var props = deletion.memoizedProps, name = props.name;
						if (null != name && "auto" !== name) {
							var pair = pairs.get(name);
							if (void 0 !== pair) {
								var className = getViewTransitionClassName(props.default, props.share);
								"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, scheduleViewTransitionEvent(deletion, props.onShare)) : restoreViewTransitionOnHostInstances(deletion.child, !1));
								pairs.delete(name);
								if (0 === pairs.size) break;
							}
						}
					}
					commitDeletedPairViewTransitions(deletion);
				}
				deletion = deletion.sibling;
			}
		}
	}
	function commitExitViewTransitions(deletion) {
		if (30 === deletion.tag) {
			var props = deletion.memoizedProps, name = getViewTransitionName(props, deletion.stateNode), pair = null !== appearingViewTransitions ? appearingViewTransitions.get(name) : void 0, className = getViewTransitionClassName(props.default, void 0 !== pair ? props.share : props.exit);
			"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? void 0 !== pair ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, appearingViewTransitions.delete(name), scheduleViewTransitionEvent(deletion, props.onShare)) : scheduleViewTransitionEvent(deletion, props.onExit) : restoreViewTransitionOnHostInstances(deletion.child, !1));
			null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
		} else if (0 !== (deletion.subtreeFlags & 33554432)) for (deletion = deletion.child; null !== deletion;) commitExitViewTransitions(deletion), deletion = deletion.sibling;
		else null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
	}
	function commitNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, name = getViewTransitionName(props, changedParent.stateNode);
				props = getViewTransitionClassName(props.default, props.update);
				changedParent.flags &= -5;
				"none" !== props && applyViewTransitionToHostInstances(changedParent, name, props, changedParent.memoizedState = [], !1);
			} else 0 !== (changedParent.subtreeFlags & 33554432) && commitNestedViewTransitions(changedParent);
			changedParent = changedParent.sibling;
		}
	}
	function restorePairedViewTransitions(parent) {
		if (0 !== (parent.subtreeFlags & 18874368)) for (parent = parent.child; null !== parent;) {
			if (22 !== parent.tag || null === parent.memoizedState) {
				if (30 === parent.tag && 0 !== (parent.flags & 18874368)) {
					var instance = parent.stateNode;
					null !== instance.paired && (instance.paired = null, restoreViewTransitionOnHostInstances(parent.child, !1));
				}
				restorePairedViewTransitions(parent);
			}
			parent = parent.sibling;
		}
	}
	function restoreEnterOrExitViewTransitions(fiber) {
		if (30 === fiber.tag) fiber.stateNode.paired = null, restoreViewTransitionOnHostInstances(fiber.child, !1), restorePairedViewTransitions(fiber);
		else if (0 !== (fiber.subtreeFlags & 33554432)) for (fiber = fiber.child; null !== fiber;) restoreEnterOrExitViewTransitions(fiber), fiber = fiber.sibling;
		else restorePairedViewTransitions(fiber);
	}
	function restoreNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) 30 === changedParent.tag ? restoreViewTransitionOnHostInstances(changedParent.child, !1) : 0 !== (changedParent.subtreeFlags & 33554432) && restoreNestedViewTransitions(changedParent), changedParent = changedParent.sibling;
	}
	function measureViewTransitionHostInstancesRecursive(parentViewTransition, child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== previousMeasurements && viewTransitionHostInstanceIdx < previousMeasurements.length) {
					var previousMeasurement = previousMeasurements[viewTransitionHostInstanceIdx], nextMeasurement = measureInstance(instance);
					if (previousMeasurement.view || nextMeasurement.view) inViewport = !0;
					var JSCompiler_temp;
					if (JSCompiler_temp = 0 === (parentViewTransition.flags & 4)) if (nextMeasurement.clip) JSCompiler_temp = !0;
					else {
						JSCompiler_temp = previousMeasurement.rect;
						var newRect = nextMeasurement.rect;
						JSCompiler_temp = JSCompiler_temp.y !== newRect.y || JSCompiler_temp.x !== newRect.x || JSCompiler_temp.height !== newRect.height || JSCompiler_temp.width !== newRect.width;
					}
					JSCompiler_temp && (parentViewTransition.flags |= 4);
					nextMeasurement.abs ? nextMeasurement = !previousMeasurement.abs : (previousMeasurement = previousMeasurement.rect, nextMeasurement = nextMeasurement.rect, nextMeasurement = previousMeasurement.height !== nextMeasurement.height || previousMeasurement.width !== nextMeasurement.width);
					nextMeasurement && (parentViewTransition.flags |= 32);
				} else parentViewTransition.flags |= 32;
				0 !== (parentViewTransition.flags & 4) && applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
				inViewport && 0 !== (parentViewTransition.flags & 4) || (null === viewTransitionCancelableChildren && (viewTransitionCancelableChildren = []), viewTransitionCancelableChildren.push(instance, 0 === viewTransitionHostInstanceIdx ? oldName : oldName + "_" + viewTransitionHostInstanceIdx, child.memoizedProps));
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions ? parentViewTransition.flags |= child.flags & 32 : measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function measureNestedViewTransitions(changedParent, gesture) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, state = changedParent.stateNode, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, props.update);
				if (gesture) {
					state = state.clones;
					var previousMeasurements = null === state ? null : state.map(measureClonedInstance);
				} else previousMeasurements = changedParent.memoizedState, changedParent.memoizedState = null;
				state = changedParent;
				var child = changedParent.child;
				viewTransitionHostInstanceIdx = 0;
				name = measureViewTransitionHostInstancesRecursive(state, child, name, name, className, previousMeasurements, !1);
				0 !== (changedParent.flags & 4) && name && (gesture || scheduleViewTransitionEvent(changedParent, props.onUpdate));
			} else 0 !== (changedParent.subtreeFlags & 33554432) && measureNestedViewTransitions(changedParent, gesture);
			changedParent = changedParent.sibling;
		}
	}
	var offscreenSubtreeIsHidden = !1;
	var offscreenSubtreeWasHidden = !1;
	var offscreenDirectParentIsHidden = !1;
	var needsFormReset = !1;
	var PossiblyWeakSet = "function" === typeof WeakSet ? WeakSet : Set;
	var nextEffect = null;
	var viewTransitionContextChanged = !1;
	var inUpdateViewTransition = !1;
	var rootViewTransitionAffected = !1;
	var rootViewTransitionNameCanceled = !1;
	function commitBeforeMutationEffects(root, firstChild, committedLanes) {
		root = root.containerInfo;
		eventsEnabled = _enabled;
		root = getActiveElementDeep(root);
		if (hasSelectionCapabilities(root)) {
			if ("selectionStart" in root) var JSCompiler_temp = {
				start: root.selectionStart,
				end: root.selectionEnd
			};
			else a: {
				JSCompiler_temp = (JSCompiler_temp = root.ownerDocument) && JSCompiler_temp.defaultView || window;
				var selection = JSCompiler_temp.getSelection && JSCompiler_temp.getSelection();
				if (selection && 0 !== selection.rangeCount) {
					JSCompiler_temp = selection.anchorNode;
					var anchorOffset = selection.anchorOffset, focusNode = selection.focusNode;
					selection = selection.focusOffset;
					try {
						JSCompiler_temp.nodeType, focusNode.nodeType;
					} catch (e$21) {
						JSCompiler_temp = null;
						break a;
					}
					var length = 0, start = -1, end = -1, indexWithinAnchor = 0, indexWithinFocus = 0, node = root, parentNode = null;
					b: for (;;) {
						for (var next;;) {
							node !== JSCompiler_temp || 0 !== anchorOffset && 3 !== node.nodeType || (start = length + anchorOffset);
							node !== focusNode || 0 !== selection && 3 !== node.nodeType || (end = length + selection);
							3 === node.nodeType && (length += node.nodeValue.length);
							if (null === (next = node.firstChild)) break;
							parentNode = node;
							node = next;
						}
						for (;;) {
							if (node === root) break b;
							parentNode === JSCompiler_temp && ++indexWithinAnchor === anchorOffset && (start = length);
							parentNode === focusNode && ++indexWithinFocus === selection && (end = length);
							if (null !== (next = node.nextSibling)) break;
							node = parentNode;
							parentNode = node.parentNode;
						}
						node = next;
					}
					JSCompiler_temp = -1 === start || -1 === end ? null : {
						start,
						end
					};
				} else JSCompiler_temp = null;
			}
			JSCompiler_temp = JSCompiler_temp || {
				start: 0,
				end: 0
			};
		} else JSCompiler_temp = null;
		selectionInformation = {
			focusedElem: root,
			selectionRange: JSCompiler_temp
		};
		_enabled = !1;
		committedLanes = (committedLanes & 335544064) === committedLanes;
		nextEffect = firstChild;
		for (firstChild = committedLanes ? 9270 : 1024; null !== nextEffect;) {
			root = nextEffect;
			if (committedLanes && (JSCompiler_temp = root.deletions, null !== JSCompiler_temp)) for (anchorOffset = 0; anchorOffset < JSCompiler_temp.length; anchorOffset++) committedLanes && commitExitViewTransitions(JSCompiler_temp[anchorOffset]);
			if (null === root.alternate && 0 !== (root.flags & 2)) committedLanes && trackEnterViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes);
			else {
				if (22 === root.tag) {
					if (JSCompiler_temp = root.alternate, null !== root.memoizedState) {
						null !== JSCompiler_temp && null === JSCompiler_temp.memoizedState && committedLanes && commitExitViewTransitions(JSCompiler_temp);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					} else if (null !== JSCompiler_temp && null !== JSCompiler_temp.memoizedState) {
						committedLanes && trackEnterViewTransitions(root);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					}
				}
				JSCompiler_temp = root.child;
				0 !== (root.subtreeFlags & firstChild) && null !== JSCompiler_temp ? (JSCompiler_temp.return = root, nextEffect = JSCompiler_temp) : (committedLanes && commitNestedViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes));
			}
		}
		appearingViewTransitions = null;
	}
	function commitBeforeMutationEffects_complete(isViewTransitionEligible$jscomp$0) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect, isViewTransitionEligible = isViewTransitionEligible$jscomp$0, current = fiber.alternate, flags = fiber.flags;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (0 !== (flags & 1024) && null !== current) {
						isViewTransitionEligible = void 0;
						flags = current.memoizedProps;
						current = current.memoizedState;
						var instance = fiber.stateNode;
						try {
							var resolvedPrevProps = resolveClassComponentProps(fiber.type, flags);
							isViewTransitionEligible = instance.getSnapshotBeforeUpdate(resolvedPrevProps, current);
							instance.__reactInternalSnapshotBeforeUpdate = isViewTransitionEligible;
						} catch (error) {
							captureCommitPhaseError(fiber, fiber.return, error);
						}
					}
					break;
				case 3:
					if (0 !== (flags & 1024)) {
						if (current = fiber.stateNode.containerInfo, isViewTransitionEligible = current.nodeType, 9 === isViewTransitionEligible) clearContainerSparingly(current);
						else if (1 === isViewTransitionEligible) switch (current.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								clearContainerSparingly(current);
								break;
							default: current.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					isViewTransitionEligible && null !== current && (isViewTransitionEligible = getViewTransitionName(current.memoizedProps, current.stateNode), flags = fiber.memoizedProps, flags = getViewTransitionClassName(flags.default, flags.update), "none" !== flags && applyViewTransitionToHostInstances(current, isViewTransitionEligible, flags, current.memoizedState = [], !0));
					break;
				default: if (0 !== (flags & 1024)) throw Error(formatProdErrorMessage(163));
			}
			current = fiber.sibling;
			if (null !== current) {
				current.return = fiber.return;
				nextEffect = current;
				break;
			}
			nextEffect = fiber.return;
		}
	}
	function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitHookEffectListMount(5, finishedWork);
				break;
			case 1:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 4) if (finishedRoot = finishedWork.stateNode, null === current) try {
					finishedRoot.componentDidMount();
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				else {
					var prevProps = resolveClassComponentProps(finishedWork.type, current.memoizedProps);
					current = current.memoizedState;
					try {
						finishedRoot.componentDidUpdate(prevProps, current, finishedRoot.__reactInternalSnapshotBeforeUpdate);
					} catch (error$146) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error$146);
					}
				}
				flags & 64 && commitClassCallbacks(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 64 && (finishedRoot = finishedWork.updateQueue, null !== finishedRoot)) {
					current = null;
					if (null !== finishedWork.child) switch (finishedWork.child.tag) {
						case 27:
						case 5:
							current = finishedWork.child.stateNode;
							break;
						case 1: current = finishedWork.child.stateNode;
					}
					try {
						commitCallbacks(finishedRoot, current);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 27: null === current && flags & 4 && commitHostSingletonAcquisition(finishedWork);
			case 26:
			case 5:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				null === current && flags & 4 && commitHostMount(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 12:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				break;
			case 31:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
				break;
			case 13:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
				flags & 64 && (finishedRoot = finishedWork.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot && (finishedWork = retryDehydratedSuspenseBoundary.bind(null, finishedWork), registerSuspenseInstanceRetry(finishedRoot, finishedWork))));
				break;
			case 22:
				flags = null !== finishedWork.memoizedState || offscreenSubtreeIsHidden;
				if (!flags) {
					var newOffscreenSubtreeWasHidden = null !== current && null !== current.memoizedState || offscreenSubtreeWasHidden;
					current = offscreenSubtreeIsHidden;
					prevProps = offscreenSubtreeWasHidden;
					offscreenSubtreeIsHidden = flags;
					(offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden) && !prevProps ? (flags = 2, 0 !== (finishedWork.subtreeFlags & 8772) && (flags |= 1), recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, flags)) : recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					offscreenSubtreeIsHidden = current;
					offscreenSubtreeWasHidden = prevProps;
				}
				break;
			case 30:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 7: flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
			default: recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
		}
	}
	function hideOrUnhideAllChildren(parentFiber, isHidden) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) hideOrUnhideAllChildrenOnFiber(parentFiber, isHidden), parentFiber = parentFiber.sibling;
	}
	function hideOrUnhideAllChildrenOnFiber(fiber, isHidden) {
		switch (fiber.tag) {
			case 5:
			case 26:
				try {
					var instance = fiber.stateNode;
					if (isHidden) {
						var style = instance.style;
						"function" === typeof style.setProperty ? style.setProperty("display", "none", "important") : style.display = "none";
					} else {
						var instance$jscomp$0 = fiber.stateNode, styleProp = fiber.memoizedProps.style, display = void 0 !== styleProp && null !== styleProp && styleProp.hasOwnProperty("display") ? styleProp.display : null;
						instance$jscomp$0.style.display = null == display || "boolean" === typeof display ? "" : ("" + display).trim();
					}
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				hideOrUnhideNearestPortals(fiber, isHidden);
				break;
			case 6:
				try {
					fiber.stateNode.nodeValue = isHidden ? "" : fiber.memoizedProps, viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 18:
				try {
					var instance$jscomp$1 = fiber.stateNode;
					isHidden ? hideOrUnhideDehydratedBoundary(instance$jscomp$1, !0) : hideOrUnhideDehydratedBoundary(fiber.stateNode, !1);
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 22:
			case 23:
				null === fiber.memoizedState && hideOrUnhideAllChildren(fiber, isHidden);
				break;
			default: hideOrUnhideAllChildren(fiber, isHidden);
		}
	}
	function hideOrUnhideNearestPortals(parentFiber, isHidden$jscomp$0) {
		if (parentFiber.subtreeFlags & 67108864) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			a: {
				var fiber = parentFiber, isHidden = isHidden$jscomp$0;
				switch (fiber.tag) {
					case 4:
						hideOrUnhideAllChildrenOnFiber(fiber, isHidden);
						break a;
					case 22:
						null === fiber.memoizedState && hideOrUnhideNearestPortals(fiber, isHidden);
						break a;
					default: hideOrUnhideNearestPortals(fiber, isHidden);
				}
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function detachFiberAfterEffects(fiber) {
		var alternate = fiber.alternate;
		null !== alternate && (fiber.alternate = null, detachFiberAfterEffects(alternate));
		fiber.child = null;
		fiber.deletions = null;
		fiber.sibling = null;
		5 === fiber.tag && (alternate = fiber.stateNode, null !== alternate && detachDeletedInstance(alternate));
		fiber.stateNode = null;
		fiber.return = null;
		fiber.dependencies = null;
		fiber.memoizedProps = null;
		fiber.memoizedState = null;
		fiber.pendingProps = null;
		fiber.stateNode = null;
		fiber.updateQueue = null;
	}
	var hostParent = null;
	var hostParentIsContainer = !1;
	function recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, parent) {
		for (parent = parent.child; null !== parent;) commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, parent), parent = parent.sibling;
	}
	function commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, deletedFiber) {
		if (injectedHook && "function" === typeof injectedHook.onCommitFiberUnmount) try {
			injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);
		} catch (err) {}
		switch (deletedFiber.tag) {
			case 26:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				deletedFiber.memoizedState ? deletedFiber.memoizedState.count-- : deletedFiber.stateNode && !offscreenSubtreeWasHidden && (deletedFiber = deletedFiber.stateNode, deletedFiber.parentNode.removeChild(deletedFiber));
				break;
			case 27:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				commitFragmentInstanceDeletionEffects(deletedFiber);
				var prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer;
				isSingletonScope(deletedFiber.type) && (hostParent = deletedFiber.stateNode, hostParentIsContainer = !1);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				releaseSingletonInstance(deletedFiber.stateNode, deletedFiber.type, deletedFiber.memoizedProps);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 5: offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor), commitFragmentInstanceDeletionEffects(deletedFiber);
			case 6:
				6 === deletedFiber.tag && commitFragmentInstanceDeletionEffects(deletedFiber);
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = null;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				if (null !== hostParent) if (hostParentIsContainer) try {
					(9 === hostParent.nodeType ? hostParent.body : "HTML" === hostParent.nodeName ? hostParent.ownerDocument.body : hostParent).removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				else try {
					hostParent.removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				break;
			case 18:
				null !== hostParent && (hostParentIsContainer ? (finishedRoot = hostParent, clearHydrationBoundary(9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, deletedFiber.stateNode), retryIfBlockedOn(finishedRoot)) : clearHydrationBoundary(hostParent, deletedFiber.stateNode));
				break;
			case 4:
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = deletedFiber.stateNode.containerInfo;
				hostParentIsContainer = !0;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				commitHookEffectListUnmount(2, deletedFiber, nearestMountedAncestor);
				offscreenSubtreeWasHidden || commitHookEffectListUnmount(4, deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 1:
				offscreenSubtreeWasHidden || (safelyDetachRef(deletedFiber, nearestMountedAncestor), prevHostParent = deletedFiber.stateNode, "function" === typeof prevHostParent.componentWillUnmount && safelyCallComponentWillUnmount(deletedFiber, nearestMountedAncestor, prevHostParent));
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 21:
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 22:
				offscreenSubtreeWasHidden = (prevHostParent = offscreenSubtreeWasHidden) || null !== deletedFiber.memoizedState;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				offscreenSubtreeWasHidden = prevHostParent;
				break;
			case 30:
				safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 7:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			default: recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
		}
	}
	function commitActivityHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot))) {
			finishedRoot = finishedRoot.dehydrated;
			try {
				retryIfBlockedOn(finishedRoot);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function commitSuspenseHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot)))) try {
			retryIfBlockedOn(finishedRoot);
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function getRetryCache(finishedWork) {
		switch (finishedWork.tag) {
			case 31:
			case 13:
			case 19:
				var retryCache = finishedWork.stateNode;
				null === retryCache && (retryCache = finishedWork.stateNode = new PossiblyWeakSet());
				return retryCache;
			case 22: return finishedWork = finishedWork.stateNode, retryCache = finishedWork._retryCache, null === retryCache && (retryCache = finishedWork._retryCache = new PossiblyWeakSet()), retryCache;
			default: throw Error(formatProdErrorMessage(435, finishedWork.tag));
		}
	}
	function attachSuspenseRetryListeners(finishedWork, wakeables) {
		var retryCache = getRetryCache(finishedWork);
		wakeables.forEach(function(wakeable) {
			if (!retryCache.has(wakeable)) {
				retryCache.add(wakeable);
				var retry = resolveRetryWakeable.bind(null, finishedWork, wakeable);
				wakeable.then(retry, retry);
			}
		});
	}
	function recursivelyTraverseMutationEffects(root$jscomp$0, parentFiber, lanes) {
		var deletions = parentFiber.deletions;
		if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
			var childToDelete = deletions[i], root = root$jscomp$0, returnFiber = parentFiber, parent = returnFiber;
			a: for (; null !== parent;) {
				switch (parent.tag) {
					case 27:
						if (isSingletonScope(parent.type)) {
							hostParent = parent.stateNode;
							hostParentIsContainer = !1;
							break a;
						}
						break;
					case 5:
						hostParent = parent.stateNode;
						hostParentIsContainer = !1;
						break a;
					case 3:
					case 4:
						hostParent = parent.stateNode.containerInfo;
						hostParentIsContainer = !0;
						break a;
				}
				parent = parent.return;
			}
			if (null === hostParent) throw Error(formatProdErrorMessage(160));
			commitDeletionEffectsOnFiber(root, returnFiber, childToDelete);
			hostParent = null;
			hostParentIsContainer = !1;
			root = childToDelete.alternate;
			null !== root && (root.return = null);
			childToDelete.return = null;
		}
		if (parentFiber.subtreeFlags & 13886) for (parentFiber = parentFiber.child; null !== parentFiber;) commitMutationEffectsOnFiber(parentFiber, root$jscomp$0, lanes), parentFiber = parentFiber.sibling;
	}
	var currentHoistableRoot = null;
	function commitMutationEffectsOnFiber(finishedWork, root, lanes) {
		var current = finishedWork.alternate, flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (flags & 4 && (current = finishedWork.updateQueue, current = null !== current ? current.events : null, null !== current)) for (var ii = 0; ii < current.length; ii++) {
					var _eventPayloads$ii2 = current[ii];
					_eventPayloads$ii2.ref.impl = _eventPayloads$ii2.nextImpl;
				}
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (commitHookEffectListUnmount(3, finishedWork, finishedWork.return), commitHookEffectListMount(3, finishedWork), commitHookEffectListUnmount(5, finishedWork, finishedWork.return));
				break;
			case 1:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags & 64 && offscreenSubtreeIsHidden && (finishedWork = finishedWork.updateQueue, null !== finishedWork && (root = finishedWork.callbacks, null !== root && (lanes = finishedWork.shared.hiddenCallbacks, finishedWork.shared.hiddenCallbacks = null === lanes ? root : lanes.concat(root))));
				break;
			case 26:
				ii = currentHoistableRoot;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (flags & 4) if (flags = null !== current ? current.memoizedState : null, lanes = finishedWork.memoizedState, null === current) if (null === lanes) if (null === finishedWork.stateNode) if (offscreenSubtreeIsHidden) finishedWork.stateNode = createHoistableInstance(finishedWork.type, finishedWork.memoizedProps, root.containerInfo, finishedWork);
				else {
					a: {
						root = finishedWork.type;
						lanes = finishedWork.memoizedProps;
						flags = ii.ownerDocument || ii;
						b: switch (root) {
							case "title":
								current = flags.getElementsByTagName("title")[0];
								if (!current || current[internalHoistableMarker] || current[internalInstanceKey] || "http://www.w3.org/2000/svg" === current.namespaceURI || current.hasAttribute("itemprop")) current = flags.createElement(root), flags.head.insertBefore(current, flags.querySelector("head > title"));
								setInitialProperties(current, root, lanes);
								current[internalInstanceKey] = finishedWork;
								markNodeAsHoistable(current);
								root = current;
								break a;
							case "link":
								if (ii = getHydratableHoistableCache("link", "href", flags).get(root + (lanes.href || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("href") === (null == lanes.href || "" === lanes.href ? null : lanes.href) && current.getAttribute("rel") === (null == lanes.rel ? null : lanes.rel) && current.getAttribute("title") === (null == lanes.title ? null : lanes.title) && current.getAttribute("crossorigin") === (null == lanes.crossOrigin ? null : lanes.crossOrigin)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							case "meta":
								if (ii = getHydratableHoistableCache("meta", "content", flags).get(root + (lanes.content || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("content") === (null == lanes.content ? null : "" + lanes.content) && current.getAttribute("name") === (null == lanes.name ? null : lanes.name) && current.getAttribute("property") === (null == lanes.property ? null : lanes.property) && current.getAttribute("http-equiv") === (null == lanes.httpEquiv ? null : lanes.httpEquiv) && current.getAttribute("charset") === (null == lanes.charSet ? null : lanes.charSet)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							default: throw Error(formatProdErrorMessage(468, root));
						}
						current[internalInstanceKey] = finishedWork;
						markNodeAsHoistable(current);
						root = current;
					}
					finishedWork.stateNode = root;
				}
				else offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode);
				else finishedWork.stateNode = acquireResource(ii, lanes, finishedWork.memoizedProps);
				else flags !== lanes ? (null === flags ? (root = current.stateNode, null === root || offscreenSubtreeWasHidden || root.parentNode.removeChild(root)) : flags.count--, null === lanes ? offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode) : acquireResource(ii, lanes, finishedWork.memoizedProps)) : null === lanes && null !== finishedWork.stateNode && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 27:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				null !== current && flags & 4 && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 5:
				ii = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = !1;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenDirectParentIsHidden = ii;
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (finishedWork.flags & 32) {
					root = finishedWork.stateNode;
					try {
						setTextContent(root, ""), viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				flags & 4 && null != finishedWork.stateNode && (root = finishedWork.memoizedProps, commitHostUpdate(finishedWork, root, null !== current ? current.memoizedProps : root));
				flags & 1024 && (needsFormReset = !0);
				break;
			case 6:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				if (flags & 4) {
					if (null === finishedWork.stateNode) throw Error(formatProdErrorMessage(162));
					root = finishedWork.memoizedProps;
					lanes = finishedWork.stateNode;
					try {
						lanes.nodeValue = root, viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 3:
				viewTransitionMutationContext = !1;
				tagCaches = null;
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(root.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				currentHoistableRoot = ii;
				commitReconciliationEffects(finishedWork);
				if (flags & 4 && null !== current && current.memoizedState.isDehydrated) try {
					retryIfBlockedOn(root.containerInfo);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				needsFormReset && (needsFormReset = !1, recursivelyResetForms(finishedWork));
				viewTransitionMutationContext = !1;
				break;
			case 4:
				flags = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = offscreenSubtreeIsHidden;
				current = pushMutationContext();
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(finishedWork.stateNode.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				currentHoistableRoot = ii;
				viewTransitionMutationContext && inUpdateViewTransition && (rootViewTransitionAffected = !0);
				viewTransitionMutationContext = current;
				offscreenDirectParentIsHidden = flags;
				break;
			case 12:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				break;
			case 31:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 13:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				finishedWork.child.flags & 8192 && null !== finishedWork.memoizedState !== (null !== current && null !== current.memoizedState) && (globalMostRecentFallbackTime = now());
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 22:
				ii = null !== finishedWork.memoizedState;
				_eventPayloads$ii2 = null !== current && null !== current.memoizedState;
				var prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden, prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden, prevOffscreenDirectParentIsHidden$166 = offscreenDirectParentIsHidden;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || ii;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166 || ii;
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || _eventPayloads$ii2;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
				commitReconciliationEffects(finishedWork);
				flags & 8192 && (root = finishedWork.stateNode, root._visibility = ii ? root._visibility & -2 : root._visibility | 1, !ii || null === current || _eventPayloads$ii2 || offscreenSubtreeIsHidden || offscreenSubtreeWasHidden || (root = _eventPayloads$ii2 || offscreenSubtreeWasHidden, lanes = offscreenSubtreeIsHidden, current = offscreenSubtreeWasHidden, offscreenSubtreeIsHidden = ii || offscreenSubtreeIsHidden, offscreenSubtreeWasHidden = root, recursivelyTraverseDisappearLayoutEffects(finishedWork, 2), offscreenSubtreeIsHidden = lanes, offscreenSubtreeWasHidden = current), !ii && offscreenDirectParentIsHidden || hideOrUnhideAllChildren(finishedWork, ii));
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (lanes = root.retryQueue, null !== lanes && (root.retryQueue = null, attachSuspenseRetryListeners(finishedWork, lanes))));
				break;
			case 19:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 30:
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags = pushMutationContext();
				ii = inUpdateViewTransition;
				_eventPayloads$ii2 = (lanes & 335544064) === lanes;
				prevOffscreenSubtreeIsHidden = finishedWork.memoizedProps;
				inUpdateViewTransition = _eventPayloads$ii2 && "none" !== getViewTransitionClassName(prevOffscreenSubtreeIsHidden.default, prevOffscreenSubtreeIsHidden.update);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				_eventPayloads$ii2 && null !== current && viewTransitionMutationContext && (finishedWork.flags |= 4);
				inUpdateViewTransition = ii;
				viewTransitionMutationContext = flags;
				break;
			case 21: break;
			case 7: flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return)), current && null !== current.stateNode && (current.stateNode._fragmentFiber = finishedWork);
			default: recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork);
		}
	}
	function commitReconciliationEffects(finishedWork) {
		var flags = finishedWork.flags;
		if (flags & 2) {
			try {
				for (var hostParentFiber, parentFiber = finishedWork.return; null !== parentFiber;) {
					if (isHostParent(parentFiber)) {
						hostParentFiber = parentFiber;
						break;
					}
					parentFiber = parentFiber.return;
				}
				parentFiber = null;
				for (var parent = finishedWork.return; null !== parent;) {
					if (isFragmentInstanceParent(parent)) {
						var fragmentInstance = parent.stateNode;
						null === parentFiber ? parentFiber = [fragmentInstance] : parentFiber.push(fragmentInstance);
					}
					if (isFragmentInstanceHostBoundary(parent)) break;
					parent = parent.return;
				}
				var JSCompiler_inline_result = parentFiber;
				if (null == hostParentFiber) throw Error(formatProdErrorMessage(160));
				switch (hostParentFiber.tag) {
					case 27:
						var parent$jscomp$0 = hostParentFiber.stateNode;
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$jscomp$0, JSCompiler_inline_result);
						break;
					case 5:
						var parent$149 = hostParentFiber.stateNode;
						hostParentFiber.flags & 32 && (setTextContent(parent$149, ""), hostParentFiber.flags &= -33);
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$149, JSCompiler_inline_result);
						break;
					case 3:
					case 4:
						var parent$151 = hostParentFiber.stateNode.containerInfo;
						insertOrAppendPlacementNodeIntoContainer(finishedWork, getHostSibling(finishedWork), parent$151, JSCompiler_inline_result);
						break;
					default: throw Error(formatProdErrorMessage(161));
				}
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
			finishedWork.flags &= -3;
		}
		flags & 4096 && (finishedWork.flags &= -4097);
	}
	function recursivelyResetForms(parentFiber) {
		if (parentFiber.subtreeFlags & 1024) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var fiber = parentFiber;
			recursivelyResetForms(fiber);
			5 === fiber.tag && fiber.flags & 1024 && (fiber = fiber.stateNode, _enabled = !0, fiber.reset(), _enabled = !1);
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAfterMutationEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 9270) for (parentFiber = parentFiber.child; null !== parentFiber;) commitAfterMutationEffectsOnFiber(parentFiber, root), parentFiber = parentFiber.sibling;
		else measureNestedViewTransitions(parentFiber, !1);
	}
	function commitAfterMutationEffectsOnFiber(finishedWork, root) {
		var current = finishedWork.alternate;
		if (null === current) commitEnterViewTransitions(finishedWork, !1);
		else switch (finishedWork.tag) {
			case 3:
				rootViewTransitionNameCanceled = viewTransitionContextChanged = !1;
				pushViewTransitionCancelableScope();
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				if (!viewTransitionContextChanged && !rootViewTransitionAffected) {
					finishedWork = viewTransitionCancelableChildren;
					if (null !== finishedWork) for (var i = 0; i < finishedWork.length; i += 3) {
						current = finishedWork[i];
						var oldName = finishedWork[i + 1];
						restoreViewTransitionName(current, finishedWork[i + 2]);
						current = current.ownerDocument.documentElement;
						null !== current && current.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + oldName + ")"
						});
					}
					finishedWork = root.containerInfo;
					finishedWork = 9 === finishedWork.nodeType ? finishedWork.documentElement : finishedWork.ownerDocument.documentElement;
					null !== finishedWork && "" === finishedWork.style.viewTransitionName && (finishedWork.style.viewTransitionName = "none", finishedWork.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), finishedWork.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					}));
					rootViewTransitionNameCanceled = !0;
				}
				viewTransitionCancelableChildren = null;
				break;
			case 5:
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				break;
			case 4:
				i = viewTransitionContextChanged;
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (rootViewTransitionAffected = !0);
				viewTransitionContextChanged = i;
				break;
			case 22:
				null === finishedWork.memoizedState && (null !== current.memoizedState ? commitEnterViewTransitions(finishedWork, !1) : recursivelyTraverseAfterMutationEffects(root, finishedWork));
				break;
			case 30:
				i = viewTransitionContextChanged;
				oldName = pushViewTransitionCancelableScope();
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (finishedWork.flags |= 4);
				var props = finishedWork.memoizedProps, state = finishedWork.stateNode;
				root = getViewTransitionName(props, state);
				state = getViewTransitionName(current.memoizedProps, state);
				var className = getViewTransitionClassName(props.default, props.update);
				"none" === className ? root = !1 : (props = current.memoizedState, current.memoizedState = null, current = finishedWork.child, viewTransitionHostInstanceIdx = 0, root = measureViewTransitionHostInstancesRecursive(finishedWork, current, root, state, className, props, !0), viewTransitionHostInstanceIdx !== (null === props ? 0 : props.length) && (finishedWork.flags |= 32));
				0 !== (finishedWork.flags & 4) && root ? (scheduleViewTransitionEvent(finishedWork, finishedWork.memoizedProps.onUpdate), viewTransitionCancelableChildren = oldName) : null !== oldName && (oldName.push.apply(oldName, viewTransitionCancelableChildren), viewTransitionCancelableChildren = oldName);
				viewTransitionContextChanged = 0 !== (finishedWork.flags & 32) ? !0 : i;
				break;
			default: recursivelyTraverseAfterMutationEffects(root, finishedWork);
		}
	}
	function recursivelyTraverseLayoutEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 8772) for (parentFiber = parentFiber.child; null !== parentFiber;) commitLayoutEffectOnFiber(root, parentFiber.alternate, parentFiber), parentFiber = parentFiber.sibling;
	}
	function recursivelyTraverseDisappearLayoutEffects(parentFiber, layoutEffectTraversalFlags$jscomp$0) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedWork = parentFiber, layoutEffectTraversalFlags = layoutEffectTraversalFlags$jscomp$0;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					commitHookEffectListUnmount(4, finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 1:
					safelyDetachRef(finishedWork, finishedWork.return);
					var instance = finishedWork.stateNode;
					"function" === typeof instance.componentWillUnmount && safelyCallComponentWillUnmount(finishedWork, finishedWork.return, instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && releaseSingletonInstance(finishedWork.stateNode, finishedWork.type, finishedWork.memoizedProps);
				case 5:
					safelyDetachRef(finishedWork, finishedWork.return);
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceDeletionEffects(finishedWork);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 6:
					commitFragmentInstanceDeletionEffects(finishedWork);
					break;
				case 26:
					safelyDetachRef(finishedWork, finishedWork.return);
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeWasHidden || instance.parentNode.removeChild(instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 30:
					safelyDetachRef(finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 7: safelyDetachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseReappearLayoutEffects(finishedRoot$jscomp$0, parentFiber, layoutEffectTraversalFlags) {
		layoutEffectTraversalFlags = 0 !== (parentFiber.subtreeFlags & 8772) ? layoutEffectTraversalFlags : layoutEffectTraversalFlags & -2;
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var current = parentFiber.alternate, finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags, includeWorkInProgressEffects = 0 !== (layoutEffectTraversalFlags & 1);
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					commitHookEffectListMount(4, finishedWork);
					break;
				case 1:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					current = finishedWork;
					finishedRoot = current.stateNode;
					if ("function" === typeof finishedRoot.componentDidMount) try {
						finishedRoot.componentDidMount();
					} catch (error) {
						captureCommitPhaseError(current, current.return, error);
					}
					current = finishedWork;
					finishedRoot = current.updateQueue;
					if (null !== finishedRoot) {
						var instance = current.stateNode;
						try {
							var hiddenCallbacks = finishedRoot.shared.hiddenCallbacks;
							if (null !== hiddenCallbacks) for (finishedRoot.shared.hiddenCallbacks = null, finishedRoot = 0; finishedRoot < hiddenCallbacks.length; finishedRoot++) callCallback(hiddenCallbacks[finishedRoot], instance);
						} catch (error) {
							captureCommitPhaseError(current, current.return, error);
						}
					}
					includeWorkInProgressEffects && flags & 64 && commitClassCallbacks(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && commitHostSingletonAcquisition(finishedWork);
				case 5:
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceInsertionEffects(finishedWork);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 6:
					commitFragmentInstanceInsertionEffects(finishedWork);
					break;
				case 26:
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeIsHidden || mountHoistable(getHoistableRoot(instance.ownerDocument), finishedWork.type, instance);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 12:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					break;
				case 31:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 13:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 30:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 7: safelyAttachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitOffscreenPassiveMountEffects(current, finishedWork) {
		var previousCache = null;
		null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (previousCache = current.memoizedState.cachePool.pool);
		current = null;
		null !== finishedWork.memoizedState && null !== finishedWork.memoizedState.cachePool && (current = finishedWork.memoizedState.cachePool.pool);
		current !== previousCache && (null != current && current.refCount++, null != previousCache && releaseCache(previousCache));
	}
	function commitCachePassiveMountEffect(current, finishedWork) {
		current = null;
		null !== finishedWork.alternate && (current = finishedWork.alternate.memoizedState.cache);
		finishedWork = finishedWork.memoizedState.cache;
		finishedWork !== current && (finishedWork.refCount++, null != current && releaseCache(current));
	}
	function recursivelyTraversePassiveMountEffects(root, parentFiber, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		if (parentFiber.subtreeFlags & (isViewTransitionEligible ? 10262 : 10256)) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveMountOnFiber(root, parentFiber, committedLanes, committedTransitions), parentFiber = parentFiber.sibling;
		else isViewTransitionEligible && restoreNestedViewTransitions(parentFiber);
	}
	function commitPassiveMountOnFiber(finishedRoot, finishedWork, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		isViewTransitionEligible && null === finishedWork.alternate && null !== finishedWork.return && null !== finishedWork.return.alternate && restoreEnterOrExitViewTransitions(finishedWork);
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitHookEffectListMount(9, finishedWork);
				break;
			case 1:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 3:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				isViewTransitionEligible && rootViewTransitionNameCanceled && (finishedRoot = finishedRoot.containerInfo, finishedRoot = 9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, "root" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""), finishedRoot = finishedRoot.ownerDocument.documentElement, null !== finishedRoot && "none" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""));
				flags & 2048 && (flags = null, null !== finishedWork.alternate && (flags = finishedWork.alternate.memoizedState.cache), finishedWork = finishedWork.memoizedState.cache, finishedWork !== flags && (finishedWork.refCount++, null != flags && releaseCache(flags)));
				break;
			case 12:
				if (flags & 2048) {
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					flags = finishedWork.stateNode;
					try {
						var _finishedWork$memoize2 = finishedWork.memoizedProps, id = _finishedWork$memoize2.id, onPostCommit = _finishedWork$memoize2.onPostCommit;
						"function" === typeof onPostCommit && onPostCommit(id, null === finishedWork.alternate ? "mount" : "update", flags.passiveEffectDuration, -0);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				} else recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 31:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 13:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 23: break;
			case 22:
				_finishedWork$memoize2 = finishedWork.stateNode;
				id = finishedWork.alternate;
				null !== finishedWork.memoizedState ? (isViewTransitionEligible && null !== id && null === id.memoizedState && restoreEnterOrExitViewTransitions(id), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork)) : (isViewTransitionEligible && null !== id && null !== id.memoizedState && restoreEnterOrExitViewTransitions(finishedWork), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : (_finishedWork$memoize2._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, 0 !== (finishedWork.subtreeFlags & 10256) || !1)));
				flags & 2048 && commitOffscreenPassiveMountEffects(id, finishedWork);
				break;
			case 24:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
				break;
			case 30:
				isViewTransitionEligible && (flags = finishedWork.alternate, null !== flags && (restoreViewTransitionOnHostInstances(flags.child, !0), restoreViewTransitionOnHostInstances(finishedWork.child, !0)));
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			default: recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
		}
	}
	function recursivelyTraverseReconnectPassiveEffects(finishedRoot$jscomp$0, parentFiber, committedLanes$jscomp$0, committedTransitions$jscomp$0, includeWorkInProgressEffects) {
		includeWorkInProgressEffects = includeWorkInProgressEffects && (0 !== (parentFiber.subtreeFlags & 10256) || !1);
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, committedLanes = committedLanes$jscomp$0, committedTransitions = committedTransitions$jscomp$0, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					commitHookEffectListMount(8, finishedWork);
					break;
				case 23: break;
				case 22:
					var instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState ? instance._visibility & 2 ? recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork) : (instance._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects));
					includeWorkInProgressEffects && flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					includeWorkInProgressEffects && flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAtomicPassiveEffects(finishedRoot$jscomp$0, parentFiber) {
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 22:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	var suspenseyCommitFlag = 8192;
	function recursivelyAccumulateSuspenseyCommit(parentFiber, committedLanes, suspendedState) {
		if (parentFiber.subtreeFlags & suspenseyCommitFlag) for (parentFiber = parentFiber.child; null !== parentFiber;) accumulateSuspenseyCommitOnFiber(parentFiber, committedLanes, suspendedState), parentFiber = parentFiber.sibling;
	}
	function accumulateSuspenseyCommitOnFiber(fiber, committedLanes, suspendedState) {
		switch (fiber.tag) {
			case 26:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (null !== fiber.memoizedState ? suspendResource(suspendedState, currentHoistableRoot, fiber.memoizedState, fiber.memoizedProps) : (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber)));
				break;
			case 5:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber));
				break;
			case 3:
			case 4:
				var previousHoistableRoot = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(fiber.stateNode.containerInfo);
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				currentHoistableRoot = previousHoistableRoot;
				break;
			case 22:
				null === fiber.memoizedState && (previousHoistableRoot = fiber.alternate, null !== previousHoistableRoot && null !== previousHoistableRoot.memoizedState ? (previousHoistableRoot = suspenseyCommitFlag, suspenseyCommitFlag = 16777216, recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState), suspenseyCommitFlag = previousHoistableRoot) : recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState));
				break;
			case 30:
				if (0 !== (fiber.flags & suspenseyCommitFlag) && (previousHoistableRoot = fiber.memoizedProps.name, null != previousHoistableRoot && "auto" !== previousHoistableRoot)) {
					var state = fiber.stateNode;
					state.paired = null;
					null === appearingViewTransitions && (appearingViewTransitions = /* @__PURE__ */ new Map());
					appearingViewTransitions.set(previousHoistableRoot, state);
				}
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				break;
			default: recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
		}
	}
	function detachAlternateSiblings(parentFiber) {
		var previousFiber = parentFiber.alternate;
		if (null !== previousFiber && (parentFiber = previousFiber.child, null !== parentFiber)) {
			previousFiber.child = null;
			do
				previousFiber = parentFiber.sibling, parentFiber.sibling = null, parentFiber = previousFiber;
			while (null !== parentFiber);
		}
	}
	function recursivelyTraversePassiveUnmountEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveUnmountOnFiber(parentFiber), parentFiber = parentFiber.sibling;
	}
	function commitPassiveUnmountOnFiber(finishedWork) {
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				finishedWork.flags & 2048 && commitHookEffectListUnmount(9, finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 12:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 22:
				var instance = finishedWork.stateNode;
				null !== finishedWork.memoizedState && instance._visibility & 2 && (null === finishedWork.return || 13 !== finishedWork.return.tag) ? (instance._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(finishedWork)) : recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			default: recursivelyTraversePassiveUnmountEffects(finishedWork);
		}
	}
	function recursivelyTraverseDisconnectPassiveEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			deletions = parentFiber;
			switch (deletions.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, deletions, deletions.return);
					recursivelyTraverseDisconnectPassiveEffects(deletions);
					break;
				case 22:
					i = deletions.stateNode;
					i._visibility & 2 && (i._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(deletions));
					break;
				default: recursivelyTraverseDisconnectPassiveEffects(deletions);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot, nearestMountedAncestor) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, fiber, nearestMountedAncestor);
					break;
				case 23:
				case 22:
					if (null !== fiber.memoizedState && null !== fiber.memoizedState.cachePool) {
						var cache = fiber.memoizedState.cachePool.pool;
						null != cache && cache.refCount++;
					}
					break;
				case 24: releaseCache(fiber.memoizedState.cache);
			}
			cache = fiber.child;
			if (null !== cache) cache.return = fiber, nextEffect = cache;
			else a: for (fiber = deletedSubtreeRoot; null !== nextEffect;) {
				cache = nextEffect;
				var sibling = cache.sibling, returnFiber = cache.return;
				detachFiberAfterEffects(cache);
				if (cache === fiber) {
					nextEffect = null;
					break a;
				}
				if (null !== sibling) {
					sibling.return = returnFiber;
					nextEffect = sibling;
					break a;
				}
				nextEffect = returnFiber;
			}
		}
	}
	var DefaultAsyncDispatcher = {
		getCacheForType: function(resourceType) {
			var cache = readContext(CacheContext), cacheForType = cache.data.get(resourceType);
			void 0 === cacheForType && (cacheForType = resourceType(), cache.data.set(resourceType, cacheForType));
			return cacheForType;
		},
		cacheSignal: function() {
			return readContext(CacheContext).controller.signal;
		}
	};
	var PossiblyWeakMap = "function" === typeof WeakMap ? WeakMap : Map;
	var executionContext = 0;
	var workInProgressRoot = null;
	var workInProgress = null;
	var workInProgressRootRenderLanes = 0;
	var workInProgressSuspendedReason = 0;
	var workInProgressThrownValue = null;
	var workInProgressRootDidSkipSuspendedSiblings = !1;
	var workInProgressRootIsPrerendering = !1;
	var workInProgressRootDidAttachPingListener = !1;
	var entangledRenderLanes = 0;
	var workInProgressRootExitStatus = 0;
	var workInProgressRootSkippedLanes = 0;
	var workInProgressRootInterleavedUpdatedLanes = 0;
	var workInProgressRootPingedLanes = 0;
	var workInProgressDeferredLane = 0;
	var workInProgressSuspendedRetryLanes = 0;
	var workInProgressRootConcurrentErrors = null;
	var workInProgressRootRecoverableErrors = null;
	var workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
	var globalMostRecentFallbackTime = 0;
	var globalMostRecentTransitionTime = 0;
	var workInProgressRootRenderTargetTime = Infinity;
	var workInProgressTransitions = null;
	var legacyErrorBoundariesThatAlreadyFailed = null;
	var pendingEffectsStatus = 0;
	var pendingEffectsRoot = null;
	var pendingFinishedWork = null;
	var pendingEffectsLanes = 0;
	var pendingEffectsRemainingLanes = 0;
	var pendingPassiveTransitions = null;
	var pendingRecoverableErrors = null;
	var pendingViewTransition = null;
	var pendingViewTransitionEvents = null;
	var pendingTransitionTypes = null;
	var nestedUpdateCount = 0;
	var rootWithNestedUpdates = null;
	function requestUpdateLane() {
		return 0 !== (executionContext & 2) && 0 !== workInProgressRootRenderLanes ? workInProgressRootRenderLanes & -workInProgressRootRenderLanes : null !== ReactSharedInternals.T ? requestTransitionLane() : resolveUpdatePriority();
	}
	function requestDeferredLane() {
		if (0 === workInProgressDeferredLane) if (0 === (workInProgressRootRenderLanes & 536870912) || isHydrating) {
			var lane = nextTransitionDeferredLane;
			nextTransitionDeferredLane <<= 1;
			0 === (nextTransitionDeferredLane & 3932160) && (nextTransitionDeferredLane = 262144);
			workInProgressDeferredLane = lane;
		} else workInProgressDeferredLane = 536870912;
		lane = suspenseHandlerStackCursor.current;
		null !== lane && (lane.flags |= 32);
		return workInProgressDeferredLane;
	}
	function scheduleViewTransitionEvent(fiber, callback) {
		if (null != callback) {
			var state = fiber.stateNode, instance = state.ref;
			null === instance && (instance = state.ref = createViewTransitionInstance(getViewTransitionName(fiber.memoizedProps, state)));
			null === pendingViewTransitionEvents && (pendingViewTransitionEvents = []);
			pendingViewTransitionEvents.push(callback.bind(null, instance));
		}
	}
	function scheduleUpdateOnFiber(root, fiber, lane) {
		if (root === workInProgressRoot && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) prepareFreshStack(root, 0), markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
		markRootUpdated$1(root, lane);
		if (0 === (executionContext & 2) || root !== workInProgressRoot) root === workInProgressRoot && (0 === (executionContext & 2) && (workInProgressRootInterleavedUpdatedLanes |= lane), 4 === workInProgressRootExitStatus && markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1)), ensureRootIsScheduled(root);
	}
	function performWorkOnRoot(root$jscomp$0, lanes, forceSync) {
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		var shouldTimeSlice = !forceSync && 0 === (lanes & 127) && 0 === (lanes & root$jscomp$0.expiredLanes) || checkIfRootIsPrerendering(root$jscomp$0, lanes), exitStatus = shouldTimeSlice ? renderRootConcurrent(root$jscomp$0, lanes) : renderRootSync(root$jscomp$0, lanes, !0), renderWasConcurrent = shouldTimeSlice;
		do {
			if (0 === exitStatus) {
				workInProgressRootIsPrerendering && !shouldTimeSlice && markRootSuspended(root$jscomp$0, lanes, 0, !1);
				break;
			} else {
				forceSync = root$jscomp$0.current.alternate;
				if (renderWasConcurrent && !isRenderConsistentWithExternalStores(forceSync)) {
					exitStatus = renderRootSync(root$jscomp$0, lanes, !1);
					renderWasConcurrent = !1;
					continue;
				}
				if (2 === exitStatus) {
					renderWasConcurrent = lanes;
					if (root$jscomp$0.errorRecoveryDisabledLanes & renderWasConcurrent) var JSCompiler_inline_result = 0;
					else JSCompiler_inline_result = root$jscomp$0.pendingLanes & -536870913, JSCompiler_inline_result = 0 !== JSCompiler_inline_result ? JSCompiler_inline_result : JSCompiler_inline_result & 536870912 ? 536870912 : 0;
					if (0 !== JSCompiler_inline_result) {
						lanes = JSCompiler_inline_result;
						a: {
							var root = root$jscomp$0;
							exitStatus = workInProgressRootConcurrentErrors;
							var wasRootDehydrated = root.current.memoizedState.isDehydrated;
							wasRootDehydrated && (prepareFreshStack(root, JSCompiler_inline_result).flags |= 256);
							JSCompiler_inline_result = renderRootSync(root, JSCompiler_inline_result, !1);
							if (2 !== JSCompiler_inline_result && 6 !== JSCompiler_inline_result) {
								if (workInProgressRootDidAttachPingListener && !wasRootDehydrated) {
									root.errorRecoveryDisabledLanes |= renderWasConcurrent;
									workInProgressRootInterleavedUpdatedLanes |= renderWasConcurrent;
									exitStatus = 4;
									break a;
								}
								renderWasConcurrent = workInProgressRootRecoverableErrors;
								workInProgressRootRecoverableErrors = exitStatus;
								null !== renderWasConcurrent && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = renderWasConcurrent : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, renderWasConcurrent));
							}
							exitStatus = JSCompiler_inline_result;
						}
						renderWasConcurrent = !1;
						if (2 !== exitStatus) continue;
					}
				}
				if (1 === exitStatus) {
					prepareFreshStack(root$jscomp$0, 0);
					markRootSuspended(root$jscomp$0, lanes, 0, !0);
					break;
				}
				a: {
					shouldTimeSlice = root$jscomp$0;
					renderWasConcurrent = exitStatus;
					switch (renderWasConcurrent) {
						case 0:
						case 1: throw Error(formatProdErrorMessage(345));
						case 4: if ((lanes & 4194048) !== lanes && (lanes & 62914560) !== lanes) break;
						case 6:
							markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
							break a;
						case 2:
							workInProgressRootRecoverableErrors = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(formatProdErrorMessage(329));
					}
					if ((lanes & 62914560) === lanes && (exitStatus = globalMostRecentFallbackTime + 300 - now(), 10 < exitStatus)) {
						markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
						if (0 !== getNextLanes(shouldTimeSlice, 0, !0)) break a;
						pendingEffectsLanes = lanes;
						shouldTimeSlice.timeoutHandle = scheduleTimeout(completeRootWhenReady.bind(null, shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, "Throttled", -0, 0), exitStatus);
						break a;
					}
					completeRootWhenReady(shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, null, -0, 0);
				}
			}
			break;
		} while (1);
		ensureRootIsScheduled(root$jscomp$0);
	}
	function completeRootWhenReady(root, finishedWork, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, completedRenderStartTime, completedRenderEndTime) {
		root.timeoutHandle = -1;
		var subtreeFlags = finishedWork.subtreeFlags, isViewTransitionEligible = (lanes & 335544064) === lanes;
		suspendedCommitReason = null;
		if (isViewTransitionEligible || subtreeFlags & 8192 || 16785408 === (subtreeFlags & 16785408)) {
			if (suspendedCommitReason = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: noop$1
			}, appearingViewTransitions = null, accumulateSuspenseyCommitOnFiber(finishedWork, lanes, suspendedCommitReason), isViewTransitionEligible && (subtreeFlags = suspendedCommitReason, isViewTransitionEligible = root.containerInfo, isViewTransitionEligible = (9 === isViewTransitionEligible.nodeType ? isViewTransitionEligible : isViewTransitionEligible.ownerDocument).__reactViewTransition, null != isViewTransitionEligible && (subtreeFlags.count++, subtreeFlags.waitingForViewTransition = !0, subtreeFlags = onUnsuspend.bind(subtreeFlags), isViewTransitionEligible.finished.then(subtreeFlags, subtreeFlags))), subtreeFlags = (lanes & 62914560) === lanes ? globalMostRecentFallbackTime - now() : (lanes & 4194048) === lanes ? globalMostRecentTransitionTime - now() : 0, subtreeFlags = waitForCommitToBeReady(suspendedCommitReason, subtreeFlags), null !== subtreeFlags) {
				pendingEffectsLanes = lanes;
				root.cancelPendingCommit = subtreeFlags(completeRoot.bind(null, root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, null, completedRenderStartTime, completedRenderEndTime));
				markRootSuspended(root, lanes, spawnedLane, !didSkipSuspendedSiblings);
				return;
			}
		}
		completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason);
	}
	function isRenderConsistentWithExternalStores(finishedWork) {
		for (var node = finishedWork;;) {
			var tag = node.tag;
			if ((0 === tag || 11 === tag || 15 === tag) && node.flags & 16384 && (tag = node.updateQueue, null !== tag && (tag = tag.stores, null !== tag))) for (var i = 0; i < tag.length; i++) {
				var check = tag[i], getSnapshot = check.getSnapshot;
				check = check.value;
				try {
					if (!objectIs(getSnapshot(), check)) return !1;
				} catch (error) {
					return !1;
				}
			}
			tag = node.child;
			if (node.subtreeFlags & 16384 && null !== tag) tag.return = node, node = tag;
			else {
				if (node === finishedWork) break;
				for (; null === node.sibling;) {
					if (null === node.return || node.return === finishedWork) return !0;
					node = node.return;
				}
				node.sibling.return = node.return;
				node = node.sibling;
			}
		}
		return !0;
	}
	function markRootSuspended(root, suspendedLanes, spawnedLane, didAttemptEntireTree) {
		suspendedLanes = getEntangledLanes(root, suspendedLanes);
		suspendedLanes &= ~workInProgressRootPingedLanes;
		suspendedLanes &= ~workInProgressRootInterleavedUpdatedLanes;
		root.suspendedLanes |= suspendedLanes;
		root.pingedLanes &= ~suspendedLanes;
		didAttemptEntireTree && (root.warmLanes |= suspendedLanes);
		didAttemptEntireTree = root.expirationTimes;
		for (var lanes = suspendedLanes; 0 < lanes;) {
			var index$6 = 31 - clz32(lanes), lane = 1 << index$6;
			didAttemptEntireTree[index$6] = -1;
			lanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, suspendedLanes);
	}
	function flushSyncWork$1() {
		return 0 === (executionContext & 6) ? (flushSyncWorkAcrossRoots_impl(0, !1), !1) : !0;
	}
	function resetWorkInProgressStack() {
		if (null !== workInProgress) {
			if (0 === workInProgressSuspendedReason) var interruptedWork = workInProgress.return;
			else interruptedWork = workInProgress, lastContextDependency = currentlyRenderingFiber$1 = null, resetHooksOnUnwind(interruptedWork), thenableState$1 = null, thenableIndexCounter$1 = 0, interruptedWork = workInProgress;
			for (; null !== interruptedWork;) unwindInterruptedWork(interruptedWork.alternate, interruptedWork), interruptedWork = interruptedWork.return;
			workInProgress = null;
		}
	}
	function prepareFreshStack(root, lanes) {
		var timeoutHandle = root.timeoutHandle;
		-1 !== timeoutHandle && (root.timeoutHandle = -1, cancelTimeout(timeoutHandle));
		timeoutHandle = root.cancelPendingCommit;
		null !== timeoutHandle && (root.cancelPendingCommit = null, timeoutHandle());
		pendingEffectsLanes = 0;
		resetWorkInProgressStack();
		workInProgressRoot = root;
		workInProgress = timeoutHandle = createWorkInProgress(root.current, null);
		workInProgressRootRenderLanes = lanes;
		workInProgressSuspendedReason = 0;
		workInProgressThrownValue = null;
		workInProgressRootDidSkipSuspendedSiblings = !1;
		workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		workInProgressRootDidAttachPingListener = !1;
		workInProgressSuspendedRetryLanes = workInProgressDeferredLane = workInProgressRootPingedLanes = workInProgressRootInterleavedUpdatedLanes = workInProgressRootSkippedLanes = workInProgressRootExitStatus = 0;
		workInProgressRootRecoverableErrors = workInProgressRootConcurrentErrors = null;
		workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
		entangledRenderLanes = getEntangledLanes(root, lanes);
		finishQueueingConcurrentUpdates();
		return timeoutHandle;
	}
	function handleThrow(root, thrownValue) {
		currentlyRenderingFiber = null;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		thrownValue === SuspenseException || thrownValue === SuspenseActionException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 3) : thrownValue === SuspenseyCommitException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 4) : workInProgressSuspendedReason = thrownValue === SelectiveHydrationException ? 8 : null !== thrownValue && "object" === typeof thrownValue && "function" === typeof thrownValue.then ? 6 : 1;
		workInProgressThrownValue = thrownValue;
		null === workInProgress && (workInProgressRootExitStatus = 1, logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current)));
	}
	function shouldRemainOnPreviousScreen() {
		var handler = suspenseHandlerStackCursor.current;
		return null === handler ? !0 : (workInProgressRootRenderLanes & 4194048) === workInProgressRootRenderLanes ? null === shellBoundary ? !0 : !1 : (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes || 0 !== (workInProgressRootRenderLanes & 536870912) ? handler === shellBoundary : !1;
	}
	function pushDispatcher() {
		var prevDispatcher = ReactSharedInternals.H;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		return null === prevDispatcher ? ContextOnlyDispatcher : prevDispatcher;
	}
	function pushAsyncDispatcher() {
		var prevAsyncDispatcher = ReactSharedInternals.A;
		ReactSharedInternals.A = DefaultAsyncDispatcher;
		return prevAsyncDispatcher;
	}
	function renderDidSuspendDelayIfPossible() {
		workInProgressRootExitStatus = 4;
		workInProgressRootDidSkipSuspendedSiblings || (workInProgressRootRenderLanes & 4194048) !== workInProgressRootRenderLanes && null !== suspenseHandlerStackCursor.current || (workInProgressRootIsPrerendering = !0);
		0 === (workInProgressRootSkippedLanes & 134217727) && 0 === (workInProgressRootInterleavedUpdatedLanes & 134217727) || null === workInProgressRoot || markRootSuspended(workInProgressRoot, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
	}
	function renderRootSync(root, lanes, shouldYieldForPrerendering) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) workInProgressTransitions = null, prepareFreshStack(root, lanes);
		lanes = !1;
		var exitStatus = workInProgressRootExitStatus;
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					var unitOfWork = workInProgress, thrownValue = workInProgressThrownValue;
					switch (workInProgressSuspendedReason) {
						case 8:
							resetWorkInProgressStack();
							exitStatus = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							null === suspenseHandlerStackCursor.current && (lanes = !0);
							var reason = workInProgressSuspendedReason;
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
							if (shouldYieldForPrerendering && workInProgressRootIsPrerendering) {
								exitStatus = 0;
								break a;
							}
							break;
						default: reason = workInProgressSuspendedReason, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
					}
				}
				workLoopSync();
				exitStatus = workInProgressRootExitStatus;
				break;
			} catch (thrownValue$184) {
				handleThrow(root, thrownValue$184);
			}
		while (1);
		lanes && root.shellSuspendCounter++;
		lastContextDependency = currentlyRenderingFiber$1 = null;
		executionContext = prevExecutionContext;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		null === workInProgress && (workInProgressRoot = null, workInProgressRootRenderLanes = 0, finishQueueingConcurrentUpdates());
		return exitStatus;
	}
	function workLoopSync() {
		for (; null !== workInProgress;) performUnitOfWork(workInProgress);
	}
	function renderRootConcurrent(root, lanes) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes ? (workInProgressTransitions = null, workInProgressRootRenderTargetTime = now() + 500, prepareFreshStack(root, lanes)) : workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					lanes = workInProgress;
					var thrownValue = workInProgressThrownValue;
					b: switch (workInProgressSuspendedReason) {
						case 1:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 1);
							break;
						case 2:
						case 9:
							if (isThenableResolved(thrownValue)) {
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								replaySuspendedUnitOfWork(lanes);
								break;
							}
							lanes = function() {
								2 !== workInProgressSuspendedReason && 9 !== workInProgressSuspendedReason || workInProgressRoot !== root || (workInProgressSuspendedReason = 7);
								ensureRootIsScheduled(root);
							};
							thrownValue.then(lanes, lanes);
							break a;
						case 3:
							workInProgressSuspendedReason = 7;
							break a;
						case 4:
							workInProgressSuspendedReason = 5;
							break a;
						case 7:
							isThenableResolved(thrownValue) ? (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, replaySuspendedUnitOfWork(lanes)) : (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, lanes, thrownValue, 7));
							break;
						case 5:
							var resource = null;
							switch (workInProgress.tag) {
								case 26: resource = workInProgress.memoizedState;
								case 5:
								case 27:
									var hostFiber = workInProgress;
									if (resource ? preloadResource(resource) : hostFiber.stateNode.complete) {
										workInProgressSuspendedReason = 0;
										workInProgressThrownValue = null;
										var sibling = hostFiber.sibling;
										if (null !== sibling) workInProgress = sibling;
										else {
											var returnFiber = hostFiber.return;
											null !== returnFiber ? (workInProgress = returnFiber, completeUnitOfWork(returnFiber)) : workInProgress = null;
										}
										break b;
									}
							}
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 5);
							break;
						case 6:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 6);
							break;
						case 8:
							resetWorkInProgressStack();
							workInProgressRootExitStatus = 6;
							break a;
						default: throw Error(formatProdErrorMessage(462));
					}
				}
				workLoopConcurrentByScheduler();
				break;
			} catch (thrownValue$186) {
				handleThrow(root, thrownValue$186);
			}
		while (1);
		lastContextDependency = currentlyRenderingFiber$1 = null;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		executionContext = prevExecutionContext;
		if (null !== workInProgress) return 0;
		workInProgressRoot = null;
		workInProgressRootRenderLanes = 0;
		finishQueueingConcurrentUpdates();
		return workInProgressRootExitStatus;
	}
	function workLoopConcurrentByScheduler() {
		for (; null !== workInProgress && !shouldYield();) performUnitOfWork(workInProgress);
	}
	function performUnitOfWork(unitOfWork) {
		var next = beginWork(unitOfWork.alternate, unitOfWork, entangledRenderLanes);
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function replaySuspendedUnitOfWork(unitOfWork) {
		var next = unitOfWork;
		var current = next.alternate;
		switch (next.tag) {
			case 15:
			case 0:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type, void 0, workInProgressRootRenderLanes);
				break;
			case 11:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type.render, next.ref, workInProgressRootRenderLanes);
				break;
			case 5:
				resetHooksOnUnwind(next);
				var fiber = next;
				fiber === hydrationParentFiber && (isHydrating ? (popToNextHostParent(fiber), 5 === fiber.tag && null != fiber.stateNode && (nextHydratableInstance = fiber.stateNode)) : (popToNextHostParent(fiber), isHydrating = !0));
			default: unwindInterruptedWork(current, next), next = workInProgress = resetWorkInProgress(next, entangledRenderLanes), next = beginWork(current, next, entangledRenderLanes);
		}
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, suspendedReason) {
		lastContextDependency = currentlyRenderingFiber$1 = null;
		resetHooksOnUnwind(unitOfWork);
		thenableState$1 = null;
		thenableIndexCounter$1 = 0;
		var returnFiber = unitOfWork.return;
		try {
			if (throwException(root, returnFiber, unitOfWork, thrownValue, workInProgressRootRenderLanes)) {
				workInProgressRootExitStatus = 1;
				logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
				workInProgress = null;
				return;
			}
		} catch (error) {
			if (null !== returnFiber) throw workInProgress = returnFiber, error;
			workInProgressRootExitStatus = 1;
			logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
			workInProgress = null;
			return;
		}
		if (unitOfWork.flags & 32768) {
			if (isHydrating || 1 === suspendedReason) root = !0;
			else if (workInProgressRootIsPrerendering || 0 !== (workInProgressRootRenderLanes & 536870912)) root = !1;
			else if (workInProgressRootDidSkipSuspendedSiblings = root = !0, 2 === suspendedReason || 9 === suspendedReason || 3 === suspendedReason || 6 === suspendedReason) suspendedReason = suspenseHandlerStackCursor.current, null !== suspendedReason && 13 === suspendedReason.tag && (suspendedReason.flags |= 16384);
			unwindUnitOfWork(unitOfWork, root);
		} else completeUnitOfWork(unitOfWork);
	}
	function completeUnitOfWork(unitOfWork) {
		var completedWork = unitOfWork;
		do {
			if (0 !== (completedWork.flags & 32768)) {
				unwindUnitOfWork(completedWork, workInProgressRootDidSkipSuspendedSiblings);
				return;
			}
			unitOfWork = completedWork.return;
			var next = completeWork(completedWork.alternate, completedWork, entangledRenderLanes);
			if (null !== next) {
				workInProgress = next;
				return;
			}
			completedWork = completedWork.sibling;
			if (null !== completedWork) {
				workInProgress = completedWork;
				return;
			}
			workInProgress = completedWork = unitOfWork;
		} while (null !== completedWork);
		0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 5);
	}
	function unwindUnitOfWork(unitOfWork, skipSiblings) {
		do {
			var next = unwindWork(unitOfWork.alternate, unitOfWork);
			if (null !== next) {
				next.flags &= 32767;
				workInProgress = next;
				return;
			}
			next = unitOfWork.return;
			null !== next && (next.flags |= 32768, next.subtreeFlags = 0, next.deletions = null);
			if (!skipSiblings && (unitOfWork = unitOfWork.sibling, null !== unitOfWork)) {
				workInProgress = unitOfWork;
				return;
			}
			workInProgress = unitOfWork = next;
		} while (null !== unitOfWork);
		workInProgressRootExitStatus = 6;
		workInProgress = null;
	}
	function completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedState) {
		root.cancelPendingCommit = null;
		do
			flushPendingEffects();
		while (0 !== pendingEffectsStatus);
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		if (null !== finishedWork) {
			if (finishedWork === root.current) throw Error(formatProdErrorMessage(177));
			root === workInProgressRoot && (workInProgress = workInProgressRoot = null, workInProgressRootRenderLanes = 0);
			pendingFinishedWork = finishedWork;
			pendingEffectsRoot = root;
			pendingEffectsLanes = lanes;
			pendingPassiveTransitions = transitions;
			pendingRecoverableErrors = recoverableErrors;
			commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState);
		}
	}
	function commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState) {
		var remainingLanes = finishedWork.lanes | finishedWork.childLanes;
		pendingEffectsRemainingLanes = remainingLanes;
		remainingLanes |= concurrentlyUpdatedLanes;
		markRootFinished(root, lanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes);
		pendingViewTransitionEvents = null;
		(lanes & 335544064) === lanes ? (pendingTransitionTypes = claimQueuedTransitionTypes(root), spawnedLane = 10262) : (pendingTransitionTypes = null, spawnedLane = 10256);
		0 !== (finishedWork.subtreeFlags & spawnedLane) || 0 !== (finishedWork.flags & spawnedLane) ? (root.callbackNode = null, root.callbackPriority = 0, scheduleCallback$1(NormalPriority$1, function() {
			flushPassiveEffects();
			return null;
		})) : (root.callbackNode = null, root.callbackPriority = 0);
		shouldStartViewTransition = !1;
		spawnedLane = 0 !== (finishedWork.flags & 13878);
		if (0 !== (finishedWork.subtreeFlags & 13878) || spawnedLane) {
			spawnedLane = ReactSharedInternals.T;
			ReactSharedInternals.T = null;
			updatedLanes = ReactDOMSharedInternals.p;
			ReactDOMSharedInternals.p = 2;
			suspendedRetryLanes = executionContext;
			executionContext |= 4;
			try {
				commitBeforeMutationEffects(root, finishedWork, lanes);
			} finally {
				executionContext = suspendedRetryLanes, ReactDOMSharedInternals.p = updatedLanes, ReactSharedInternals.T = spawnedLane;
			}
		}
		pendingEffectsStatus = 1;
		shouldStartViewTransition ? pendingViewTransition = startViewTransition(suspendedState, root.containerInfo, pendingTransitionTypes, flushMutationEffects, flushLayoutEffects, flushAfterMutationEffects, flushSpawnedWork, flushPassiveEffects, reportViewTransitionError, null, null) : (flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork());
	}
	function reportViewTransitionError(error) {
		if (0 !== pendingEffectsStatus) {
			var onRecoverableError = pendingEffectsRoot.onRecoverableError;
			onRecoverableError(error, { componentStack: null });
		}
	}
	function flushAfterMutationEffects() {
		3 === pendingEffectsStatus && (pendingEffectsStatus = 0, commitAfterMutationEffectsOnFiber(pendingFinishedWork, pendingEffectsRoot), pendingEffectsStatus = 4);
	}
	function flushMutationEffects() {
		if (1 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, rootMutationHasEffect = 0 !== (finishedWork.flags & 13878);
			if (0 !== (finishedWork.subtreeFlags & 13878) || rootMutationHasEffect) {
				rootMutationHasEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					inUpdateViewTransition = rootViewTransitionAffected = !1;
					commitMutationEffectsOnFiber(finishedWork, root, lanes);
					lanes = selectionInformation;
					var curFocusedElem = getActiveElementDeep(root.containerInfo), priorFocusedElem = lanes.focusedElem, priorSelectionRange = lanes.selectionRange;
					if (curFocusedElem !== priorFocusedElem && priorFocusedElem && priorFocusedElem.ownerDocument && containsNode(priorFocusedElem.ownerDocument.documentElement, priorFocusedElem)) {
						if (null !== priorSelectionRange && hasSelectionCapabilities(priorFocusedElem)) {
							var start = priorSelectionRange.start, end = priorSelectionRange.end;
							void 0 === end && (end = start);
							if ("selectionStart" in priorFocusedElem) priorFocusedElem.selectionStart = start, priorFocusedElem.selectionEnd = Math.min(end, priorFocusedElem.value.length);
							else {
								var doc = priorFocusedElem.ownerDocument || document, win = doc && doc.defaultView || window;
								if (win.getSelection) {
									var selection = win.getSelection(), length = priorFocusedElem.textContent.length, start$jscomp$0 = Math.min(priorSelectionRange.start, length), end$jscomp$0 = void 0 === priorSelectionRange.end ? start$jscomp$0 : Math.min(priorSelectionRange.end, length);
									!selection.extend && start$jscomp$0 > end$jscomp$0 && (curFocusedElem = end$jscomp$0, end$jscomp$0 = start$jscomp$0, start$jscomp$0 = curFocusedElem);
									var startMarker = getNodeForCharacterOffset(priorFocusedElem, start$jscomp$0), endMarker = getNodeForCharacterOffset(priorFocusedElem, end$jscomp$0);
									if (startMarker && endMarker && (1 !== selection.rangeCount || selection.anchorNode !== startMarker.node || selection.anchorOffset !== startMarker.offset || selection.focusNode !== endMarker.node || selection.focusOffset !== endMarker.offset)) {
										var range = doc.createRange();
										range.setStart(startMarker.node, startMarker.offset);
										selection.removeAllRanges();
										start$jscomp$0 > end$jscomp$0 ? (selection.addRange(range), selection.extend(endMarker.node, endMarker.offset)) : (range.setEnd(endMarker.node, endMarker.offset), selection.addRange(range));
									}
								}
							}
						}
						doc = [];
						for (selection = priorFocusedElem; selection = selection.parentNode;) 1 === selection.nodeType && doc.push({
							element: selection,
							left: selection.scrollLeft,
							top: selection.scrollTop
						});
						"function" === typeof priorFocusedElem.focus && priorFocusedElem.focus();
						for (priorFocusedElem = 0; priorFocusedElem < doc.length; priorFocusedElem++) {
							var info = doc[priorFocusedElem];
							info.element.scrollLeft = info.left;
							info.element.scrollTop = info.top;
						}
					}
					_enabled = !!eventsEnabled;
					selectionInformation = eventsEnabled = null;
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootMutationHasEffect;
				}
			}
			root.current = finishedWork;
			pendingEffectsStatus = 2;
		}
	}
	function flushLayoutEffects() {
		if (2 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootHasLayoutEffect = 0 !== (finishedWork.flags & 8772);
			if (0 !== (finishedWork.subtreeFlags & 8772) || rootHasLayoutEffect) {
				rootHasLayoutEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					commitLayoutEffectOnFiber(root, finishedWork.alternate, finishedWork);
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootHasLayoutEffect;
				}
			}
			pendingEffectsStatus = 3;
		}
	}
	function flushSpawnedWork() {
		if (4 === pendingEffectsStatus || 3 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var committedViewTransition = pendingViewTransition;
			pendingViewTransition = null;
			requestPaint();
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, recoverableErrors = pendingRecoverableErrors, passiveSubtreeMask = (lanes & 335544064) === lanes ? 10262 : 10256;
			0 !== (finishedWork.subtreeFlags & passiveSubtreeMask) || 0 !== (finishedWork.flags & passiveSubtreeMask) ? pendingEffectsStatus = 5 : (pendingEffectsStatus = 0, pendingFinishedWork = pendingEffectsRoot = null, releaseRootPooledCache(root, root.pendingLanes));
			passiveSubtreeMask = root.pendingLanes;
			0 === passiveSubtreeMask && (legacyErrorBoundariesThatAlreadyFailed = null);
			lanesToEventPriority(lanes);
			finishedWork = finishedWork.stateNode;
			if (injectedHook && "function" === typeof injectedHook.onCommitFiberRoot) try {
				injectedHook.onCommitFiberRoot(rendererID, finishedWork, void 0, 128 === (finishedWork.current.flags & 128));
			} catch (err) {}
			if (null !== recoverableErrors) {
				finishedWork = ReactSharedInternals.T;
				passiveSubtreeMask = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				ReactSharedInternals.T = null;
				try {
					for (var onRecoverableError = root.onRecoverableError, i = 0; i < recoverableErrors.length; i++) {
						var recoverableError = recoverableErrors[i];
						onRecoverableError(recoverableError.value, { componentStack: recoverableError.stack });
					}
				} finally {
					ReactSharedInternals.T = finishedWork, ReactDOMSharedInternals.p = passiveSubtreeMask;
				}
			}
			recoverableErrors = pendingViewTransitionEvents;
			onRecoverableError = pendingTransitionTypes;
			pendingTransitionTypes = null;
			if (null !== recoverableErrors && (pendingViewTransitionEvents = null, null === onRecoverableError && (onRecoverableError = []), null !== committedViewTransition)) for (recoverableError = 0; recoverableError < recoverableErrors.length; recoverableError++) finishedWork = (0, recoverableErrors[recoverableError])(onRecoverableError), void 0 !== finishedWork && committedViewTransition.finished.finally(finishedWork);
			0 !== (pendingEffectsLanes & 3) && flushPendingEffects();
			ensureRootIsScheduled(root);
			passiveSubtreeMask = root.pendingLanes;
			0 !== (lanes & 261930) && 0 !== (passiveSubtreeMask & 42) ? root === rootWithNestedUpdates ? nestedUpdateCount++ : (nestedUpdateCount = 0, rootWithNestedUpdates = root) : (nestedUpdateCount = 0, rootWithNestedUpdates = null);
			flushSyncWorkAcrossRoots_impl(0, !1);
		}
	}
	function releaseRootPooledCache(root, remainingLanes) {
		0 === (root.pooledCacheLanes &= remainingLanes) && (remainingLanes = root.pooledCache, null != remainingLanes && (root.pooledCache = null, releaseCache(remainingLanes)));
	}
	function flushPendingEffects() {
		null !== pendingViewTransition && (pendingViewTransition.skipTransition(), pendingViewTransition = null);
		flushMutationEffects();
		flushLayoutEffects();
		flushSpawnedWork();
		return flushPassiveEffects();
	}
	function flushPassiveEffects() {
		if (5 !== pendingEffectsStatus) return !1;
		var root = pendingEffectsRoot, remainingLanes = pendingEffectsRemainingLanes;
		pendingEffectsRemainingLanes = 0;
		var renderPriority = lanesToEventPriority(pendingEffectsLanes), prevTransition = ReactSharedInternals.T, previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 32 > renderPriority ? 32 : renderPriority;
			ReactSharedInternals.T = null;
			renderPriority = pendingPassiveTransitions;
			pendingPassiveTransitions = null;
			var root$jscomp$0 = pendingEffectsRoot, lanes = pendingEffectsLanes;
			pendingEffectsStatus = 0;
			pendingFinishedWork = pendingEffectsRoot = null;
			pendingEffectsLanes = 0;
			if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(331));
			var prevExecutionContext = executionContext;
			executionContext |= 4;
			commitPassiveUnmountOnFiber(root$jscomp$0.current);
			commitPassiveMountOnFiber(root$jscomp$0, root$jscomp$0.current, lanes, renderPriority);
			executionContext = prevExecutionContext;
			flushSyncWorkAcrossRoots_impl(0, !1);
			if (injectedHook && "function" === typeof injectedHook.onPostCommitFiberRoot) try {
				injectedHook.onPostCommitFiberRoot(rendererID, root$jscomp$0);
			} catch (err) {}
			return !0;
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition, releaseRootPooledCache(root, remainingLanes);
		}
	}
	function captureCommitPhaseErrorOnRoot(rootFiber, sourceFiber, error) {
		sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
		sourceFiber = createRootErrorUpdate(rootFiber.stateNode, sourceFiber, 2);
		rootFiber = enqueueUpdate(rootFiber, sourceFiber, 2);
		null !== rootFiber && (markRootUpdated$1(rootFiber, 2), ensureRootIsScheduled(rootFiber));
	}
	function captureCommitPhaseError(sourceFiber, nearestMountedAncestor, error) {
		if (3 === sourceFiber.tag) captureCommitPhaseErrorOnRoot(sourceFiber, sourceFiber, error);
		else for (; null !== nearestMountedAncestor;) {
			if (3 === nearestMountedAncestor.tag) {
				captureCommitPhaseErrorOnRoot(nearestMountedAncestor, sourceFiber, error);
				break;
			} else if (1 === nearestMountedAncestor.tag) {
				var instance = nearestMountedAncestor.stateNode;
				if ("function" === typeof nearestMountedAncestor.type.getDerivedStateFromError || "function" === typeof instance.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(instance))) {
					sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
					error = createClassErrorUpdate(2);
					instance = enqueueUpdate(nearestMountedAncestor, error, 2);
					null !== instance && (initializeClassErrorUpdate(error, instance, nearestMountedAncestor, sourceFiber), markRootUpdated$1(instance, 2), ensureRootIsScheduled(instance));
					break;
				}
			}
			nearestMountedAncestor = nearestMountedAncestor.return;
		}
	}
	function attachPingListener(root, wakeable, lanes) {
		var pingCache = root.pingCache;
		if (null === pingCache) {
			pingCache = root.pingCache = new PossiblyWeakMap();
			var threadIDs = /* @__PURE__ */ new Set();
			pingCache.set(wakeable, threadIDs);
		} else threadIDs = pingCache.get(wakeable), void 0 === threadIDs && (threadIDs = /* @__PURE__ */ new Set(), pingCache.set(wakeable, threadIDs));
		threadIDs.has(lanes) || (workInProgressRootDidAttachPingListener = !0, threadIDs.add(lanes), root = pingSuspendedRoot.bind(null, root, wakeable, lanes), wakeable.then(root, root));
	}
	function pingSuspendedRoot(root, wakeable, pingedLanes) {
		var pingCache = root.pingCache;
		null !== pingCache && pingCache.delete(wakeable);
		root.pingedLanes |= root.suspendedLanes & pingedLanes;
		root.warmLanes &= ~pingedLanes;
		workInProgressRoot === root && (workInProgressRootRenderLanes & pingedLanes) === pingedLanes && (4 === workInProgressRootExitStatus || 3 === workInProgressRootExitStatus && (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes && 300 > now() - globalMostRecentFallbackTime ? 0 === (executionContext & 2) ? prepareFreshStack(root, 0) : workInProgressRootPingedLanes |= pingedLanes : workInProgressRootPingedLanes |= pingedLanes, workInProgressSuspendedRetryLanes === workInProgressRootRenderLanes && (workInProgressSuspendedRetryLanes = 0));
		ensureRootIsScheduled(root);
	}
	function retryTimedOutBoundary(boundaryFiber, retryLane) {
		0 === retryLane && (retryLane = claimNextRetryLane());
		boundaryFiber = enqueueConcurrentRenderForLane(boundaryFiber, retryLane);
		null !== boundaryFiber && (markRootUpdated$1(boundaryFiber, retryLane), ensureRootIsScheduled(boundaryFiber));
	}
	function retryDehydratedSuspenseBoundary(boundaryFiber) {
		var suspenseState = boundaryFiber.memoizedState, retryLane = 0;
		null !== suspenseState && (retryLane = suspenseState.retryLane);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function resolveRetryWakeable(boundaryFiber, wakeable) {
		var retryLane = 0;
		switch (boundaryFiber.tag) {
			case 31:
			case 13:
				var retryCache = boundaryFiber.stateNode;
				var suspenseState = boundaryFiber.memoizedState;
				null !== suspenseState && (retryLane = suspenseState.retryLane);
				break;
			case 19:
				retryCache = boundaryFiber.stateNode;
				break;
			case 22:
				retryCache = boundaryFiber.stateNode._retryCache;
				break;
			default: throw Error(formatProdErrorMessage(314));
		}
		null !== retryCache && retryCache.delete(wakeable);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function scheduleCallback$1(priorityLevel, callback) {
		return scheduleCallback$3(priorityLevel, callback);
	}
	var firstScheduledRoot = null;
	var lastScheduledRoot = null;
	var didScheduleMicrotask = !1;
	var mightHavePendingSyncWork = !1;
	var isFlushingWork = !1;
	var currentEventTransitionLane = 0;
	function ensureRootIsScheduled(root) {
		root !== lastScheduledRoot && null === root.next && (null === lastScheduledRoot ? firstScheduledRoot = lastScheduledRoot = root : lastScheduledRoot = lastScheduledRoot.next = root);
		mightHavePendingSyncWork = !0;
		didScheduleMicrotask || (didScheduleMicrotask = !0, scheduleImmediateRootScheduleTask());
	}
	function flushSyncWorkAcrossRoots_impl(syncTransitionLanes, onlyLegacy) {
		if (!isFlushingWork && mightHavePendingSyncWork) {
			isFlushingWork = !0;
			do {
				var didPerformSomeWork = !1;
				for (var root$190 = firstScheduledRoot; null !== root$190;) {
					if (!onlyLegacy) if (0 !== syncTransitionLanes) {
						var pendingLanes = root$190.pendingLanes;
						if (0 === pendingLanes) var JSCompiler_inline_result = 0;
						else {
							var suspendedLanes = root$190.suspendedLanes, pingedLanes = root$190.pingedLanes;
							JSCompiler_inline_result = (1 << 31 - clz32(42 | syncTransitionLanes) + 1) - 1;
							JSCompiler_inline_result &= pendingLanes & ~(suspendedLanes & ~pingedLanes);
							JSCompiler_inline_result = JSCompiler_inline_result & 201326741 ? JSCompiler_inline_result & 201326741 | 1 : JSCompiler_inline_result ? JSCompiler_inline_result | 2 : 0;
						}
						0 !== JSCompiler_inline_result && (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					} else JSCompiler_inline_result = workInProgressRootRenderLanes, JSCompiler_inline_result = getNextLanes(root$190, root$190 === workInProgressRoot ? JSCompiler_inline_result : 0, null !== root$190.cancelPendingCommit || -1 !== root$190.timeoutHandle), 0 === (JSCompiler_inline_result & 3) || checkIfRootIsPrerendering(root$190, JSCompiler_inline_result) || (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					root$190 = root$190.next;
				}
			} while (didPerformSomeWork);
			isFlushingWork = !1;
		}
	}
	function processRootScheduleInImmediateTask() {
		processRootScheduleInMicrotask();
	}
	function processRootScheduleInMicrotask() {
		mightHavePendingSyncWork = didScheduleMicrotask = !1;
		var syncTransitionLanes = 0;
		0 !== currentEventTransitionLane && shouldAttemptEagerTransition() && (syncTransitionLanes = currentEventTransitionLane);
		for (var currentTime = now(), prev = null, root = firstScheduledRoot; null !== root;) {
			var next = root.next, nextLanes = scheduleTaskForRootDuringMicrotask(root, currentTime);
			if (0 === nextLanes) root.next = null, null === prev ? firstScheduledRoot = next : prev.next = next, null === next && (lastScheduledRoot = prev);
			else if (prev = root, 0 !== syncTransitionLanes || 0 !== (nextLanes & 3)) mightHavePendingSyncWork = !0;
			root = next;
		}
		0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus || flushSyncWorkAcrossRoots_impl(syncTransitionLanes, !1);
		0 !== currentEventTransitionLane && (currentEventTransitionLane = 0);
	}
	function scheduleTaskForRootDuringMicrotask(root, currentTime) {
		for (var suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes, expirationTimes = root.expirationTimes, lanes = root.pendingLanes & -62914561; 0 < lanes;) {
			var index$5 = 31 - clz32(lanes), lane = 1 << index$5, expirationTime = expirationTimes[index$5];
			if (-1 === expirationTime) {
				if (0 === (lane & suspendedLanes) || 0 !== (lane & pingedLanes)) expirationTimes[index$5] = computeExpirationTime(lane, currentTime);
			} else expirationTime <= currentTime && (root.expiredLanes |= lane);
			lanes &= ~lane;
		}
		currentTime = workInProgressRoot;
		suspendedLanes = workInProgressRootRenderLanes;
		suspendedLanes = getNextLanes(root, root === currentTime ? suspendedLanes : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		pingedLanes = root.callbackNode;
		if (0 === suspendedLanes || root === currentTime && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) return null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes), root.callbackNode = null, root.callbackPriority = 0;
		if (0 === (suspendedLanes & 3) || checkIfRootIsPrerendering(root, suspendedLanes)) {
			currentTime = suspendedLanes & -suspendedLanes;
			if (currentTime === root.callbackPriority) return currentTime;
			null !== pingedLanes && cancelCallback$1(pingedLanes);
			switch (lanesToEventPriority(suspendedLanes)) {
				case 2:
				case 8:
					suspendedLanes = UserBlockingPriority;
					break;
				case 32:
					suspendedLanes = NormalPriority$1;
					break;
				case 268435456:
					suspendedLanes = IdlePriority;
					break;
				default: suspendedLanes = NormalPriority$1;
			}
			pingedLanes = performWorkOnRootViaSchedulerTask.bind(null, root);
			suspendedLanes = scheduleCallback$3(suspendedLanes, pingedLanes);
			root.callbackPriority = currentTime;
			root.callbackNode = suspendedLanes;
			return currentTime;
		}
		null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes);
		root.callbackPriority = 2;
		root.callbackNode = null;
		return 2;
	}
	function performWorkOnRootViaSchedulerTask(root, didTimeout) {
		if (0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus) return root.callbackNode = null, root.callbackPriority = 0, null;
		var originalCallbackNode = root.callbackNode;
		if (flushPendingEffects() && root.callbackNode !== originalCallbackNode) return null;
		var workInProgressRootRenderLanes$jscomp$0 = workInProgressRootRenderLanes;
		workInProgressRootRenderLanes$jscomp$0 = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes$jscomp$0 : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		if (0 === workInProgressRootRenderLanes$jscomp$0) return null;
		performWorkOnRoot(root, workInProgressRootRenderLanes$jscomp$0, didTimeout);
		scheduleTaskForRootDuringMicrotask(root, now());
		return null != root.callbackNode && root.callbackNode === originalCallbackNode ? performWorkOnRootViaSchedulerTask.bind(null, root) : null;
	}
	function performSyncWorkOnRoot(root, lanes) {
		if (flushPendingEffects()) return null;
		performWorkOnRoot(root, lanes, !0);
	}
	function scheduleImmediateRootScheduleTask() {
		scheduleMicrotask(function() {
			0 !== (executionContext & 6) ? scheduleCallback$3(ImmediatePriority, processRootScheduleInImmediateTask) : processRootScheduleInMicrotask();
		});
	}
	function requestTransitionLane() {
		if (0 === currentEventTransitionLane) {
			var actionScopeLane = currentEntangledLane;
			0 === actionScopeLane && (actionScopeLane = nextTransitionUpdateLane, nextTransitionUpdateLane <<= 1, 0 === (nextTransitionUpdateLane & 261888) && (nextTransitionUpdateLane = 256));
			currentEventTransitionLane = actionScopeLane;
		}
		return currentEventTransitionLane;
	}
	function coerceFormActionProp(actionProp) {
		return null == actionProp || "symbol" === typeof actionProp || "boolean" === typeof actionProp ? null : "function" === typeof actionProp ? actionProp : sanitizeURL(actionProp);
	}
	function extractEvents$1(dispatchQueue, domEventName, maybeTargetInst, nativeEvent, nativeEventTarget) {
		if ("submit" === domEventName && maybeTargetInst && maybeTargetInst.stateNode === nativeEventTarget) {
			var action = coerceFormActionProp((nativeEventTarget[internalPropsKey] || null).action), submitter = nativeEvent.submitter;
			submitter && (domEventName = (domEventName = submitter[internalPropsKey] || null) ? coerceFormActionProp(domEventName.formAction) : submitter.getAttribute("formAction"), null !== domEventName && (action = domEventName, submitter = null));
			var event = new SyntheticEvent("action", "action", null, nativeEvent, nativeEventTarget);
			dispatchQueue.push({
				event,
				listeners: [{
					instance: null,
					listener: function() {
						if (nativeEvent.defaultPrevented) {
							if (0 !== currentEventTransitionLane) {
								var formData = new FormData(nativeEventTarget, submitter);
								startHostTransition(maybeTargetInst, {
									pending: !0,
									data: formData,
									method: nativeEventTarget.method,
									action
								}, null, formData);
							}
						} else "function" === typeof action && (event.preventDefault(), formData = new FormData(nativeEventTarget, submitter), startHostTransition(maybeTargetInst, {
							pending: !0,
							data: formData,
							method: nativeEventTarget.method,
							action
						}, action, formData));
					},
					currentTarget: nativeEventTarget
				}]
			});
		}
	}
	for (var i$jscomp$inline_1667 = 0; i$jscomp$inline_1667 < simpleEventPluginEvents.length; i$jscomp$inline_1667++) {
		var eventName$jscomp$inline_1668 = simpleEventPluginEvents[i$jscomp$inline_1667];
		registerSimpleEvent(eventName$jscomp$inline_1668.toLowerCase(), "on" + (eventName$jscomp$inline_1668[0].toUpperCase() + eventName$jscomp$inline_1668.slice(1)));
	}
	registerSimpleEvent(ANIMATION_END, "onAnimationEnd");
	registerSimpleEvent(ANIMATION_ITERATION, "onAnimationIteration");
	registerSimpleEvent(ANIMATION_START, "onAnimationStart");
	registerSimpleEvent("dblclick", "onDoubleClick");
	registerSimpleEvent("focusin", "onFocus");
	registerSimpleEvent("focusout", "onBlur");
	registerSimpleEvent(TRANSITION_RUN, "onTransitionRun");
	registerSimpleEvent(TRANSITION_START, "onTransitionStart");
	registerSimpleEvent(TRANSITION_CANCEL, "onTransitionCancel");
	registerSimpleEvent(TRANSITION_END, "onTransitionEnd");
	registerDirectEvent("onMouseEnter", ["mouseout", "mouseover"]);
	registerDirectEvent("onMouseLeave", ["mouseout", "mouseover"]);
	registerDirectEvent("onPointerEnter", ["pointerout", "pointerover"]);
	registerDirectEvent("onPointerLeave", ["pointerout", "pointerover"]);
	registerTwoPhaseEvent("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
	registerTwoPhaseEvent("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
	registerTwoPhaseEvent("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]);
	registerTwoPhaseEvent("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var mediaEventTypes = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" ");
	var nonDelegatedEvents = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(mediaEventTypes));
	function processDispatchQueue(dispatchQueue, eventSystemFlags) {
		eventSystemFlags = 0 !== (eventSystemFlags & 4);
		for (var i = 0; i < dispatchQueue.length; i++) {
			var _dispatchQueue$i = dispatchQueue[i], event = _dispatchQueue$i.event;
			_dispatchQueue$i = _dispatchQueue$i.listeners;
			a: {
				var previousInstance = void 0;
				if (eventSystemFlags) for (var i$jscomp$0 = _dispatchQueue$i.length - 1; 0 <= i$jscomp$0; i$jscomp$0--) {
					var _dispatchListeners$i = _dispatchQueue$i[i$jscomp$0], instance = _dispatchListeners$i.instance, currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
				else for (i$jscomp$0 = 0; i$jscomp$0 < _dispatchQueue$i.length; i$jscomp$0++) {
					_dispatchListeners$i = _dispatchQueue$i[i$jscomp$0];
					instance = _dispatchListeners$i.instance;
					currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
			}
		}
	}
	function listenToNonDelegatedEvent(domEventName, targetElement) {
		var JSCompiler_inline_result = targetElement[internalEventHandlersKey];
		void 0 === JSCompiler_inline_result && (JSCompiler_inline_result = targetElement[internalEventHandlersKey] = /* @__PURE__ */ new Set());
		var listenerSetKey = domEventName + "__bubble";
		JSCompiler_inline_result.has(listenerSetKey) || (addTrappedEventListener(targetElement, domEventName, 2, !1), JSCompiler_inline_result.add(listenerSetKey));
	}
	function listenToNativeEvent(domEventName, isCapturePhaseListener, target) {
		var eventSystemFlags = 0;
		isCapturePhaseListener && (eventSystemFlags |= 4);
		addTrappedEventListener(target, domEventName, eventSystemFlags, isCapturePhaseListener);
	}
	var listeningMarker = "_reactListening" + Math.random().toString(36).slice(2);
	function listenToAllSupportedEvents(rootContainerElement) {
		if (!rootContainerElement[listeningMarker]) {
			rootContainerElement[listeningMarker] = !0;
			allNativeEvents.forEach(function(domEventName) {
				"selectionchange" !== domEventName && (nonDelegatedEvents.has(domEventName) || listenToNativeEvent(domEventName, !1, rootContainerElement), listenToNativeEvent(domEventName, !0, rootContainerElement));
			});
			var ownerDocument = 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
			null === ownerDocument || ownerDocument[listeningMarker] || (ownerDocument[listeningMarker] = !0, listenToNativeEvent("selectionchange", !1, ownerDocument));
		}
	}
	function addTrappedEventListener(targetContainer, domEventName, eventSystemFlags, isCapturePhaseListener) {
		switch (getEventPriority(domEventName)) {
			case 2:
				var listenerWrapper = dispatchDiscreteEvent;
				break;
			case 8:
				listenerWrapper = dispatchContinuousEvent;
				break;
			default: listenerWrapper = dispatchEvent;
		}
		eventSystemFlags = listenerWrapper.bind(null, domEventName, eventSystemFlags, targetContainer);
		listenerWrapper = void 0;
		!passiveBrowserEventsSupported || "touchstart" !== domEventName && "touchmove" !== domEventName && "wheel" !== domEventName || (listenerWrapper = !0);
		isCapturePhaseListener ? void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, {
			capture: !0,
			passive: listenerWrapper
		}) : targetContainer.addEventListener(domEventName, eventSystemFlags, !0) : void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, { passive: listenerWrapper }) : targetContainer.addEventListener(domEventName, eventSystemFlags, !1);
	}
	function dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, targetInst$jscomp$0, targetContainer) {
		var ancestorInst = targetInst$jscomp$0;
		if (0 === (eventSystemFlags & 1) && 0 === (eventSystemFlags & 2) && null !== targetInst$jscomp$0) a: for (;;) {
			if (null === targetInst$jscomp$0) return;
			var nodeTag = targetInst$jscomp$0.tag;
			if (3 === nodeTag || 4 === nodeTag) {
				var container = targetInst$jscomp$0.stateNode.containerInfo;
				if (container === targetContainer) break;
				if (4 === nodeTag) for (nodeTag = targetInst$jscomp$0.return; null !== nodeTag;) {
					var grandTag = nodeTag.tag;
					if ((3 === grandTag || 4 === grandTag) && nodeTag.stateNode.containerInfo === targetContainer) return;
					nodeTag = nodeTag.return;
				}
				for (; null !== container;) {
					nodeTag = getClosestInstanceFromNode(container);
					if (null === nodeTag) return;
					grandTag = nodeTag.tag;
					if (5 === grandTag || 6 === grandTag || 26 === grandTag || 27 === grandTag) {
						targetInst$jscomp$0 = ancestorInst = nodeTag;
						continue a;
					}
					container = container.parentNode;
				}
			}
			targetInst$jscomp$0 = targetInst$jscomp$0.return;
		}
		batchedUpdates$1(function() {
			var targetInst = ancestorInst, nativeEventTarget = getEventTarget(nativeEvent), dispatchQueue = [];
			a: {
				var reactName = topLevelEventsToReactNames.get(domEventName);
				if (void 0 !== reactName) {
					var SyntheticEventCtor = SyntheticEvent, reactEventType = domEventName;
					switch (domEventName) {
						case "keypress": if (0 === getEventCharCode(nativeEvent)) break a;
						case "keydown":
						case "keyup":
							SyntheticEventCtor = SyntheticKeyboardEvent;
							break;
						case "focusin":
							reactEventType = "focus";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "focusout":
							reactEventType = "blur";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "beforeblur":
						case "afterblur":
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "click": if (2 === nativeEvent.button) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							SyntheticEventCtor = SyntheticMouseEvent;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							SyntheticEventCtor = SyntheticDragEvent;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							SyntheticEventCtor = SyntheticTouchEvent;
							break;
						case ANIMATION_END:
						case ANIMATION_ITERATION:
						case ANIMATION_START:
							SyntheticEventCtor = SyntheticAnimationEvent;
							break;
						case TRANSITION_END:
							SyntheticEventCtor = SyntheticTransitionEvent;
							break;
						case "scroll":
						case "scrollend":
							SyntheticEventCtor = SyntheticUIEvent;
							break;
						case "wheel":
							SyntheticEventCtor = SyntheticWheelEvent;
							break;
						case "copy":
						case "cut":
						case "paste":
							SyntheticEventCtor = SyntheticClipboardEvent;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							SyntheticEventCtor = SyntheticPointerEvent;
							break;
						case "submit":
							SyntheticEventCtor = SyntheticSubmitEvent;
							break;
						case "toggle":
						case "beforetoggle": SyntheticEventCtor = SyntheticToggleEvent;
					}
					var inCapturePhase = 0 !== (eventSystemFlags & 4), accumulateTargetOnly = !inCapturePhase && ("scroll" === domEventName || "scrollend" === domEventName), reactEventName = inCapturePhase ? null !== reactName ? reactName + "Capture" : null : reactName;
					inCapturePhase = [];
					for (var instance = targetInst, lastHostComponent; null !== instance;) {
						var _instance = instance;
						lastHostComponent = _instance.stateNode;
						_instance = _instance.tag;
						5 !== _instance && 26 !== _instance && 27 !== _instance || null === lastHostComponent || null === reactEventName || (_instance = getListener(instance, reactEventName), null != _instance && inCapturePhase.push(createDispatchListener(instance, _instance, lastHostComponent)));
						if (accumulateTargetOnly) break;
						instance = instance.return;
					}
					0 < inCapturePhase.length && (reactName = new SyntheticEventCtor(reactName, reactEventType, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
						event: reactName,
						listeners: inCapturePhase
					}));
				}
			}
			if (0 === (eventSystemFlags & 7)) {
				a: {
					SyntheticEventCtor = "mouseover" === domEventName || "pointerover" === domEventName;
					reactName = "mouseout" === domEventName || "pointerout" === domEventName;
					if (SyntheticEventCtor && nativeEvent !== currentReplayingEvent && (reactEventType = nativeEvent.relatedTarget || nativeEvent.fromElement) && (getClosestInstanceFromNode(reactEventType) || reactEventType[internalContainerInstanceKey])) break a;
					if (reactName || SyntheticEventCtor) {
						reactEventType = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget : (SyntheticEventCtor = nativeEventTarget.ownerDocument) ? SyntheticEventCtor.defaultView || SyntheticEventCtor.parentWindow : window;
						if (reactName) {
							if (SyntheticEventCtor = nativeEvent.relatedTarget || nativeEvent.toElement, reactName = targetInst, SyntheticEventCtor = SyntheticEventCtor ? getClosestInstanceFromNode(SyntheticEventCtor) : null, null !== SyntheticEventCtor && (accumulateTargetOnly = getNearestMountedFiber(SyntheticEventCtor), inCapturePhase = SyntheticEventCtor.tag, SyntheticEventCtor !== accumulateTargetOnly || 5 !== inCapturePhase && 27 !== inCapturePhase && 6 !== inCapturePhase)) SyntheticEventCtor = null;
						} else reactName = null, SyntheticEventCtor = targetInst;
						if (reactName !== SyntheticEventCtor) {
							inCapturePhase = SyntheticMouseEvent;
							_instance = "onMouseLeave";
							reactEventName = "onMouseEnter";
							instance = "mouse";
							if ("pointerout" === domEventName || "pointerover" === domEventName) inCapturePhase = SyntheticPointerEvent, _instance = "onPointerLeave", reactEventName = "onPointerEnter", instance = "pointer";
							accumulateTargetOnly = null == reactName ? reactEventType : getNodeFromInstance(reactName);
							lastHostComponent = null == SyntheticEventCtor ? reactEventType : getNodeFromInstance(SyntheticEventCtor);
							reactEventType = new inCapturePhase(_instance, instance + "leave", reactName, nativeEvent, nativeEventTarget);
							reactEventType.target = accumulateTargetOnly;
							reactEventType.relatedTarget = lastHostComponent;
							_instance = null;
							getClosestInstanceFromNode(nativeEventTarget) === targetInst && (inCapturePhase = new inCapturePhase(reactEventName, instance + "enter", SyntheticEventCtor, nativeEvent, nativeEventTarget), inCapturePhase.target = lastHostComponent, inCapturePhase.relatedTarget = accumulateTargetOnly, _instance = inCapturePhase);
							accumulateTargetOnly = _instance;
							inCapturePhase = reactName && SyntheticEventCtor ? getLowestCommonAncestor(reactName, SyntheticEventCtor, getParent) : null;
							null !== reactName && accumulateEnterLeaveListenersForEvent(dispatchQueue, reactEventType, reactName, inCapturePhase, !1);
							null !== SyntheticEventCtor && null !== accumulateTargetOnly && accumulateEnterLeaveListenersForEvent(dispatchQueue, accumulateTargetOnly, SyntheticEventCtor, inCapturePhase, !0);
						}
					}
				}
				a: {
					reactName = targetInst ? getNodeFromInstance(targetInst) : window;
					SyntheticEventCtor = reactName.nodeName && reactName.nodeName.toLowerCase();
					if ("select" === SyntheticEventCtor || "input" === SyntheticEventCtor && "file" === reactName.type) var getTargetInstFunc = getTargetInstForChangeEvent;
					else if (isTextInputElement(reactName)) if (isInputEventSupported) getTargetInstFunc = getTargetInstForInputOrChangeEvent;
					else {
						getTargetInstFunc = getTargetInstForInputEventPolyfill;
						var handleEventFunc = handleEventsForInputEventPolyfill;
					}
					else SyntheticEventCtor = reactName.nodeName, !SyntheticEventCtor || "input" !== SyntheticEventCtor.toLowerCase() || "checkbox" !== reactName.type && "radio" !== reactName.type ? targetInst && isCustomElement(targetInst.elementType) && (getTargetInstFunc = getTargetInstForChangeEvent) : getTargetInstFunc = getTargetInstForClickEvent;
					if (getTargetInstFunc && (getTargetInstFunc = getTargetInstFunc(domEventName, targetInst))) {
						createAndAccumulateChangeEvent(dispatchQueue, getTargetInstFunc, nativeEvent, nativeEventTarget);
						break a;
					}
					handleEventFunc && handleEventFunc(domEventName, reactName, targetInst);
				}
				handleEventFunc = targetInst ? getNodeFromInstance(targetInst) : window;
				switch (domEventName) {
					case "focusin":
						if (isTextInputElement(handleEventFunc) || "true" === handleEventFunc.contentEditable) activeElement = handleEventFunc, activeElementInst = targetInst, lastSelection = null;
						break;
					case "focusout":
						lastSelection = activeElementInst = activeElement = null;
						break;
					case "mousedown":
						mouseDown = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						mouseDown = !1;
						constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
						break;
					case "selectionchange": if (skipSelectionChangeEvent) break;
					case "keydown":
					case "keyup": constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
				}
				var fallbackData;
				if (canUseCompositionEvent) b: {
					switch (domEventName) {
						case "compositionstart":
							var eventType = "onCompositionStart";
							break b;
						case "compositionend":
							eventType = "onCompositionEnd";
							break b;
						case "compositionupdate":
							eventType = "onCompositionUpdate";
							break b;
					}
					eventType = void 0;
				}
				else isComposing ? isFallbackCompositionEnd(domEventName, nativeEvent) && (eventType = "onCompositionEnd") : "keydown" === domEventName && 229 === nativeEvent.keyCode && (eventType = "onCompositionStart");
				eventType && (useFallbackCompositionData && "ko" !== nativeEvent.locale && (isComposing || "onCompositionStart" !== eventType ? "onCompositionEnd" === eventType && isComposing && (fallbackData = getData()) : (root = nativeEventTarget, startText = "value" in root ? root.value : root.textContent, isComposing = !0)), handleEventFunc = accumulateTwoPhaseListeners(targetInst, eventType), 0 < handleEventFunc.length && (eventType = new SyntheticCompositionEvent(eventType, domEventName, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: eventType,
					listeners: handleEventFunc
				}), fallbackData ? eventType.data = fallbackData : (fallbackData = getDataFromCustomEvent(nativeEvent), null !== fallbackData && (eventType.data = fallbackData))));
				if (fallbackData = canUseTextInputEvent ? getNativeBeforeInputChars(domEventName, nativeEvent) : getFallbackBeforeInputChars(domEventName, nativeEvent)) eventType = accumulateTwoPhaseListeners(targetInst, "onBeforeInput"), 0 < eventType.length && (handleEventFunc = new SyntheticCompositionEvent("onBeforeInput", "beforeinput", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: handleEventFunc,
					listeners: eventType
				}), handleEventFunc.data = fallbackData);
				extractEvents$1(dispatchQueue, domEventName, targetInst, nativeEvent, nativeEventTarget);
			}
			processDispatchQueue(dispatchQueue, eventSystemFlags);
		});
	}
	function createDispatchListener(instance, listener, currentTarget) {
		return {
			instance,
			listener,
			currentTarget
		};
	}
	function accumulateTwoPhaseListeners(targetFiber, reactName) {
		for (var captureName = reactName + "Capture", listeners = []; null !== targetFiber;) {
			var _instance2 = targetFiber, stateNode = _instance2.stateNode;
			_instance2 = _instance2.tag;
			5 !== _instance2 && 26 !== _instance2 && 27 !== _instance2 || null === stateNode || (_instance2 = getListener(targetFiber, captureName), null != _instance2 && listeners.unshift(createDispatchListener(targetFiber, _instance2, stateNode)), _instance2 = getListener(targetFiber, reactName), null != _instance2 && listeners.push(createDispatchListener(targetFiber, _instance2, stateNode)));
			if (3 === targetFiber.tag) return listeners;
			targetFiber = targetFiber.return;
		}
		return [];
	}
	function getParent(inst) {
		if (null === inst) return null;
		do
			inst = inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag);
		return inst ? inst : null;
	}
	function accumulateEnterLeaveListenersForEvent(dispatchQueue, event, target, common, inCapturePhase) {
		for (var registrationName = event._reactName, listeners = []; null !== target && target !== common;) {
			var _instance3 = target, alternate = _instance3.alternate, stateNode = _instance3.stateNode;
			_instance3 = _instance3.tag;
			if (null !== alternate && alternate === common) break;
			5 !== _instance3 && 26 !== _instance3 && 27 !== _instance3 || null === stateNode || (alternate = stateNode, inCapturePhase ? (stateNode = getListener(target, registrationName), null != stateNode && listeners.unshift(createDispatchListener(target, stateNode, alternate))) : inCapturePhase || (stateNode = getListener(target, registrationName), null != stateNode && listeners.push(createDispatchListener(target, stateNode, alternate))));
			target = target.return;
		}
		0 !== listeners.length && dispatchQueue.push({
			event,
			listeners
		});
	}
	var NORMALIZE_NEWLINES_REGEX = /\r\n?/g;
	var NORMALIZE_NULL_AND_REPLACEMENT_REGEX = /\u0000|\uFFFD/g;
	function normalizeMarkupForTextOrAttribute(markup) {
		return ("string" === typeof markup ? markup : "" + markup).replace(NORMALIZE_NEWLINES_REGEX, "\n").replace(NORMALIZE_NULL_AND_REPLACEMENT_REGEX, "");
	}
	function checkForUnmatchedText(serverText, clientText) {
		clientText = normalizeMarkupForTextOrAttribute(clientText);
		return normalizeMarkupForTextOrAttribute(serverText) === clientText ? !0 : !1;
	}
	function setProp(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "children":
				if ("string" === typeof value) "body" === tag || "textarea" === tag && "" === value || setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) "body" !== tag && setTextContent(domElement, "" + value);
				else return;
				break;
			case "className":
				setValueForKnownAttribute(domElement, "class", value);
				break;
			case "tabIndex":
				setValueForKnownAttribute(domElement, "tabindex", value);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				setValueForKnownAttribute(domElement, key, value);
				break;
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "data": if ("object" !== tag) {
				setValueForKnownAttribute(domElement, "data", value);
				break;
			}
			case "src":
			case "href":
				if ("" === value && ("a" !== tag || "href" !== key)) {
					domElement.removeAttribute(key);
					break;
				}
				if (null == value || "function" === typeof value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "action":
			case "formAction":
				if ("function" === typeof value) {
					domElement.setAttribute(key, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				} else "function" === typeof prevValue && ("formAction" === key ? ("input" !== tag && setProp(domElement, tag, "name", props.name, props, null), setProp(domElement, tag, "formEncType", props.formEncType, props, null), setProp(domElement, tag, "formMethod", props.formMethod, props, null), setProp(domElement, tag, "formTarget", props.formTarget, props, null)) : (setProp(domElement, tag, "encType", props.encType, props, null), setProp(domElement, tag, "method", props.method, props, null), setProp(domElement, tag, "target", props.target, props, null)));
				if (null == value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "multiple":
				domElement.multiple = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "muted":
				domElement.muted = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (null == value || "function" === typeof value || "boolean" === typeof value || "symbol" === typeof value) {
					domElement.removeAttribute("xlink:href");
					break;
				}
				key = sanitizeURL(value);
				domElement.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", key);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, "") : domElement.removeAttribute(key);
				break;
			case "capture":
			case "download":
				!0 === value ? domElement.setAttribute(key, "") : !1 !== value && null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				null != value && "function" !== typeof value && "symbol" !== typeof value && !isNaN(value) && 1 <= value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "rowSpan":
			case "start":
				null == value || "function" === typeof value || "symbol" === typeof value || isNaN(value) ? domElement.removeAttribute(key) : domElement.setAttribute(key, value);
				break;
			case "popover":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				setValueForAttribute(domElement, "popover", value);
				break;
			case "xlinkActuate":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:actuate", value);
				break;
			case "xlinkArcrole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:arcrole", value);
				break;
			case "xlinkRole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:role", value);
				break;
			case "xlinkShow":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:show", value);
				break;
			case "xlinkTitle":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:title", value);
				break;
			case "xlinkType":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:type", value);
				break;
			case "xmlBase":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:base", value);
				break;
			case "xmlLang":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:lang", value);
				break;
			case "xmlSpace":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:space", value);
				break;
			case "is":
				setValueForAttribute(domElement, "is", value);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < key.length) || "o" !== key[0] && "O" !== key[0] || "n" !== key[1] && "N" !== key[1]) key = aliases.get(key) || key, setValueForAttribute(domElement, key, value);
			else return;
		}
		viewTransitionMutationContext = !0;
	}
	function setPropOnCustomElement(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "children":
				if ("string" === typeof value) setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) setTextContent(domElement, "" + value);
				else return;
				break;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": return;
			case "innerText":
			case "textContent": return;
			default:
				if (!registrationNameDependencies.hasOwnProperty(key)) a: {
					if ("o" === key[0] && "n" === key[1] && (props = key.endsWith("Capture"), prevValue = key.slice(2, props ? key.length - 7 : void 0), tag = domElement[internalPropsKey] || null, tag = null != tag ? tag[key] : null, "function" === typeof tag && domElement.removeEventListener(prevValue, tag, props), "function" === typeof value)) {
						"function" !== typeof tag && null !== tag && (key in domElement ? domElement[key] = null : domElement.hasAttribute(key) && domElement.removeAttribute(key));
						domElement.addEventListener(prevValue, value, props);
						break a;
					}
					viewTransitionMutationContext = !0;
					key in domElement ? domElement[key] = value : !0 === value ? domElement.setAttribute(key, "") : setValueForAttribute(domElement, key, value);
				}
				return;
		}
		viewTransitionMutationContext = !0;
	}
	function setInitialProperties(domElement, tag, props) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				var hasSrc = !1, hasSrcSet = !1, propKey;
				for (propKey in props) if (props.hasOwnProperty(propKey)) {
					var propValue = props[propKey];
					if (null != propValue) switch (propKey) {
						case "src":
							hasSrc = !0;
							break;
						case "srcSet":
							hasSrcSet = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
						default: setProp(domElement, tag, propKey, propValue, props, null);
					}
				}
				hasSrcSet && setProp(domElement, tag, "srcSet", props.srcSet, props, null);
				hasSrc && setProp(domElement, tag, "src", props.src, props, null);
				return;
			case "input":
				listenToNonDelegatedEvent("invalid", domElement);
				var defaultValue = propKey = propValue = hasSrcSet = null, checked = null, defaultChecked = null;
				for (hasSrc in props) if (props.hasOwnProperty(hasSrc)) {
					var propValue$204 = props[hasSrc];
					if (null != propValue$204) switch (hasSrc) {
						case "name":
							hasSrcSet = propValue$204;
							break;
						case "type":
							propValue = propValue$204;
							break;
						case "checked":
							checked = propValue$204;
							break;
						case "defaultChecked":
							defaultChecked = propValue$204;
							break;
						case "value":
							propKey = propValue$204;
							break;
						case "defaultValue":
							defaultValue = propValue$204;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propValue$204) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: setProp(domElement, tag, hasSrc, propValue$204, props, null);
					}
				}
				initInput(domElement, propKey, defaultValue, checked, defaultChecked, propValue, hasSrcSet, !1);
				return;
			case "select":
				listenToNonDelegatedEvent("invalid", domElement);
				hasSrc = propValue = propKey = null;
				for (hasSrcSet in props) if (props.hasOwnProperty(hasSrcSet) && (defaultValue = props[hasSrcSet], null != defaultValue)) switch (hasSrcSet) {
					case "value":
						propKey = defaultValue;
						break;
					case "defaultValue":
						propValue = defaultValue;
						break;
					case "multiple": hasSrc = defaultValue;
					default: setProp(domElement, tag, hasSrcSet, defaultValue, props, null);
				}
				tag = propKey;
				props = propValue;
				domElement.multiple = !!hasSrc;
				null != tag ? updateOptions(domElement, !!hasSrc, tag, !1) : null != props && updateOptions(domElement, !!hasSrc, props, !0);
				return;
			case "textarea":
				listenToNonDelegatedEvent("invalid", domElement);
				propKey = hasSrcSet = hasSrc = null;
				for (propValue in props) if (props.hasOwnProperty(propValue) && (defaultValue = props[propValue], null != defaultValue)) switch (propValue) {
					case "value":
						hasSrc = defaultValue;
						break;
					case "defaultValue":
						hasSrcSet = defaultValue;
						break;
					case "children":
						propKey = defaultValue;
						break;
					case "dangerouslySetInnerHTML":
						if (null != defaultValue) throw Error(formatProdErrorMessage(91));
						break;
					default: setProp(domElement, tag, propValue, defaultValue, props, null);
				}
				initTextarea(domElement, hasSrc, hasSrcSet, propKey);
				return;
			case "option":
				for (checked in props) if (props.hasOwnProperty(checked) && (hasSrc = props[checked], null != hasSrc)) switch (checked) {
					case "selected":
						domElement.selected = hasSrc && "function" !== typeof hasSrc && "symbol" !== typeof hasSrc;
						break;
					default: setProp(domElement, tag, checked, hasSrc, props, null);
				}
				return;
			case "dialog":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				listenToNonDelegatedEvent("cancel", domElement);
				listenToNonDelegatedEvent("close", domElement);
				break;
			case "iframe":
			case "object":
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "video":
			case "audio":
				for (hasSrc = 0; hasSrc < mediaEventTypes.length; hasSrc++) listenToNonDelegatedEvent(mediaEventTypes[hasSrc], domElement);
				break;
			case "image":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", domElement);
				break;
			case "embed":
			case "source":
			case "link": listenToNonDelegatedEvent("error", domElement), listenToNonDelegatedEvent("load", domElement);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (defaultChecked in props) if (props.hasOwnProperty(defaultChecked) && (hasSrc = props[defaultChecked], null != hasSrc)) switch (defaultChecked) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
					default: setProp(domElement, tag, defaultChecked, hasSrc, props, null);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (propValue$204 in props) props.hasOwnProperty(propValue$204) && (hasSrc = props[propValue$204], void 0 !== hasSrc && setPropOnCustomElement(domElement, tag, propValue$204, hasSrc, props, void 0));
				return;
			}
		}
		for (defaultValue in props) props.hasOwnProperty(defaultValue) && (hasSrc = props[defaultValue], null != hasSrc && setProp(domElement, tag, defaultValue, hasSrc, props, null));
	}
	var emptyProps = {};
	function updateProperties(domElement, tag, lastProps, nextProps) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var name = null, type = null, value = null, defaultValue = null, lastDefaultValue = null, checked = null, defaultChecked = null;
				for (propKey in lastProps) {
					var lastProp = lastProps[propKey];
					if (lastProps.hasOwnProperty(propKey) && null != lastProp) switch (propKey) {
						case "checked": break;
						case "value": break;
						case "defaultValue": lastDefaultValue = lastProp;
						default: nextProps.hasOwnProperty(propKey) || setProp(domElement, tag, propKey, null, nextProps, lastProp);
					}
				}
				for (var propKey$221 in nextProps) {
					var propKey = nextProps[propKey$221];
					lastProp = lastProps[propKey$221];
					if (nextProps.hasOwnProperty(propKey$221) && (null != propKey || null != lastProp)) switch (propKey$221) {
						case "type":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							type = propKey;
							break;
						case "name":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							name = propKey;
							break;
						case "checked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							checked = propKey;
							break;
						case "defaultChecked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultChecked = propKey;
							break;
						case "value":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							value = propKey;
							break;
						case "defaultValue":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultValue = propKey;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propKey) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: propKey !== lastProp && setProp(domElement, tag, propKey$221, propKey, nextProps, lastProp);
					}
				}
				updateInput(domElement, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name);
				return;
			case "select":
				propKey = value = defaultValue = propKey$221 = null;
				for (type in lastProps) if (lastDefaultValue = lastProps[type], lastProps.hasOwnProperty(type) && null != lastDefaultValue) switch (type) {
					case "value": break;
					case "multiple": propKey = lastDefaultValue;
					default: nextProps.hasOwnProperty(type) || setProp(domElement, tag, type, null, nextProps, lastDefaultValue);
				}
				for (name in nextProps) if (type = nextProps[name], lastDefaultValue = lastProps[name], nextProps.hasOwnProperty(name) && (null != type || null != lastDefaultValue)) switch (name) {
					case "value":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						propKey$221 = type;
						break;
					case "defaultValue":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						defaultValue = type;
						break;
					case "multiple": type !== lastDefaultValue && (viewTransitionMutationContext = !0), value = type;
					default: type !== lastDefaultValue && setProp(domElement, tag, name, type, nextProps, lastDefaultValue);
				}
				tag = defaultValue;
				lastProps = value;
				nextProps = propKey;
				null != propKey$221 ? updateOptions(domElement, !!lastProps, propKey$221, !1) : !!nextProps !== !!lastProps && (null != tag ? updateOptions(domElement, !!lastProps, tag, !0) : updateOptions(domElement, !!lastProps, lastProps ? [] : "", !1));
				return;
			case "textarea":
				propKey = propKey$221 = null;
				for (defaultValue in lastProps) if (name = lastProps[defaultValue], lastProps.hasOwnProperty(defaultValue) && null != name && !nextProps.hasOwnProperty(defaultValue)) switch (defaultValue) {
					case "value": break;
					case "children": break;
					default: setProp(domElement, tag, defaultValue, null, nextProps, name);
				}
				for (value in nextProps) if (name = nextProps[value], type = lastProps[value], nextProps.hasOwnProperty(value) && (null != name || null != type)) switch (value) {
					case "value":
						name !== type && (viewTransitionMutationContext = !0);
						propKey$221 = name;
						break;
					case "defaultValue":
						name !== type && (viewTransitionMutationContext = !0);
						propKey = name;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (null != name) throw Error(formatProdErrorMessage(91));
						break;
					default: name !== type && setProp(domElement, tag, value, name, nextProps, type);
				}
				updateTextarea(domElement, propKey$221, propKey);
				return;
			case "option":
				for (var propKey$237 in lastProps) if (propKey$221 = lastProps[propKey$237], lastProps.hasOwnProperty(propKey$237) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$237)) switch (propKey$237) {
					case "selected":
						domElement.selected = !1;
						break;
					default: setProp(domElement, tag, propKey$237, null, nextProps, propKey$221);
				}
				for (lastDefaultValue in nextProps) if (propKey$221 = nextProps[lastDefaultValue], propKey = lastProps[lastDefaultValue], nextProps.hasOwnProperty(lastDefaultValue) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (lastDefaultValue) {
					case "selected":
						propKey$221 !== propKey && (viewTransitionMutationContext = !0);
						domElement.selected = propKey$221 && "function" !== typeof propKey$221 && "symbol" !== typeof propKey$221;
						break;
					default: setProp(domElement, tag, lastDefaultValue, propKey$221, nextProps, propKey);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var propKey$242 in lastProps) propKey$221 = lastProps[propKey$242], lastProps.hasOwnProperty(propKey$242) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$242) && setProp(domElement, tag, propKey$242, null, nextProps, propKey$221);
				for (checked in nextProps) if (propKey$221 = nextProps[checked], propKey = lastProps[checked], nextProps.hasOwnProperty(checked) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (checked) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (null != propKey$221) throw Error(formatProdErrorMessage(137, tag));
						break;
					default: setProp(domElement, tag, checked, propKey$221, nextProps, propKey);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (var propKey$247 in lastProps) propKey$221 = lastProps[propKey$247], lastProps.hasOwnProperty(propKey$247) && void 0 !== propKey$221 && !nextProps.hasOwnProperty(propKey$247) && setPropOnCustomElement(domElement, tag, propKey$247, void 0, nextProps, propKey$221);
				for (defaultChecked in nextProps) propKey$221 = nextProps[defaultChecked], propKey = lastProps[defaultChecked], !nextProps.hasOwnProperty(defaultChecked) || propKey$221 === propKey || void 0 === propKey$221 && void 0 === propKey || setPropOnCustomElement(domElement, tag, defaultChecked, propKey$221, nextProps, propKey);
				return;
			}
		}
		for (var propKey$252 in lastProps) propKey$221 = lastProps[propKey$252], lastProps.hasOwnProperty(propKey$252) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$252) && setProp(domElement, tag, propKey$252, null, nextProps, propKey$221);
		for (lastProp in nextProps) propKey$221 = nextProps[lastProp], propKey = lastProps[lastProp], !nextProps.hasOwnProperty(lastProp) || propKey$221 === propKey || null == propKey$221 && null == propKey || setProp(domElement, tag, lastProp, propKey$221, nextProps, propKey);
	}
	function isLikelyStaticResource(initiatorType) {
		switch (initiatorType) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function estimateBandwidth() {
		if ("function" === typeof performance.getEntriesByType) {
			for (var count = 0, bits = 0, resourceEntries = performance.getEntriesByType("resource"), i = 0; i < resourceEntries.length; i++) {
				var entry = resourceEntries[i], transferSize = entry.transferSize, initiatorType = entry.initiatorType, duration = entry.duration;
				if (transferSize && duration && isLikelyStaticResource(initiatorType)) {
					initiatorType = 0;
					duration = entry.responseEnd;
					for (i += 1; i < resourceEntries.length; i++) {
						var overlapEntry = resourceEntries[i], overlapStartTime = overlapEntry.startTime;
						if (overlapStartTime > duration) break;
						var overlapTransferSize = overlapEntry.transferSize, overlapInitiatorType = overlapEntry.initiatorType;
						overlapTransferSize && isLikelyStaticResource(overlapInitiatorType) && (overlapEntry = overlapEntry.responseEnd, initiatorType += overlapTransferSize * (overlapEntry < duration ? 1 : (duration - overlapStartTime) / (overlapEntry - overlapStartTime)));
					}
					--i;
					bits += 8 * (transferSize + initiatorType) / (entry.duration / 1e3);
					count++;
					if (10 < count) break;
				}
			}
			if (0 < count) return bits / count / 1e6;
		}
		return navigator.connection && (count = navigator.connection.downlink, "number" === typeof count) ? count : 5;
	}
	var eventsEnabled = null;
	var selectionInformation = null;
	function getOwnerDocumentFromRootContainer(rootContainerElement) {
		return 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
	}
	function getOwnHostContext(namespaceURI) {
		switch (namespaceURI) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function getChildHostContextProd(parentNamespace, type) {
		if (0 === parentNamespace) switch (type) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return 1 === parentNamespace && "foreignObject" === type ? 0 : parentNamespace;
	}
	function createHoistableInstance(type, props, rootContainerInstance, internalInstanceHandle) {
		rootContainerInstance = getOwnerDocumentFromRootContainer(rootContainerInstance).createElement(type);
		rootContainerInstance[internalInstanceKey] = internalInstanceHandle;
		rootContainerInstance[internalPropsKey] = props;
		setInitialProperties(rootContainerInstance, type, props);
		markNodeAsHoistable(rootContainerInstance);
		return rootContainerInstance;
	}
	function shouldSetTextContent(type, props) {
		return "textarea" === type || "noscript" === type || "string" === typeof props.children || "number" === typeof props.children || "bigint" === typeof props.children || "object" === typeof props.dangerouslySetInnerHTML && null !== props.dangerouslySetInnerHTML && null != props.dangerouslySetInnerHTML.__html;
	}
	var currentPopstateTransitionEvent = null;
	function shouldAttemptEagerTransition() {
		var event = window.event;
		if (event && "popstate" === event.type) {
			if (event === currentPopstateTransitionEvent) return !1;
			currentPopstateTransitionEvent = event;
			return !0;
		}
		currentPopstateTransitionEvent = null;
		return !1;
	}
	var scheduleTimeout = "function" === typeof setTimeout ? setTimeout : void 0;
	var cancelTimeout = "function" === typeof clearTimeout ? clearTimeout : void 0;
	var localPromise = "function" === typeof Promise ? Promise : void 0;
	var localRequestAnimationFrame = "function" === typeof requestAnimationFrame ? requestAnimationFrame : scheduleTimeout;
	var scheduleMicrotask = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof localPromise ? function(callback) {
		return localPromise.resolve(null).then(callback).catch(handleErrorInNextTick);
	} : scheduleTimeout;
	function handleErrorInNextTick(error) {
		setTimeout(function() {
			throw error;
		});
	}
	function isSingletonScope(type) {
		return "head" === type;
	}
	function clearHydrationBoundary(parentInstance, hydrationInstance) {
		var node = hydrationInstance, depth = 0;
		do {
			var nextNode = node.nextSibling;
			parentInstance.removeChild(node);
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node || "/&" === node) {
				if (0 === depth) {
					parentInstance.removeChild(nextNode);
					retryIfBlockedOn(hydrationInstance);
					return;
				}
				depth--;
			} else if ("$" === node || "$?" === node || "$~" === node || "$!" === node || "&" === node) depth++;
			else if ("html" === node) clearSingletonPreambleContribution(parentInstance.ownerDocument.documentElement);
			else if ("head" === node) {
				node = parentInstance.ownerDocument.head;
				clearSingletonPreambleContribution(node);
				for (var node$jscomp$0 = node.firstChild; node$jscomp$0;) {
					var nextNode$jscomp$0 = node$jscomp$0.nextSibling, nodeName = node$jscomp$0.nodeName;
					node$jscomp$0[internalHoistableMarker] || "SCRIPT" === nodeName || "STYLE" === nodeName || "LINK" === nodeName && "stylesheet" === node$jscomp$0.rel.toLowerCase() || node.removeChild(node$jscomp$0);
					node$jscomp$0 = nextNode$jscomp$0;
				}
			} else "body" === node && clearSingletonPreambleContribution(parentInstance.ownerDocument.body);
			node = nextNode;
		} while (node);
		retryIfBlockedOn(hydrationInstance);
	}
	function hideOrUnhideDehydratedBoundary(suspenseInstance, isHidden) {
		var node = suspenseInstance;
		suspenseInstance = 0;
		do {
			var nextNode = node.nextSibling;
			1 === node.nodeType ? isHidden ? (node._stashedDisplay = node.style.display, node.style.display = "none") : (node.style.display = node._stashedDisplay || "", "" === node.getAttribute("style") && node.removeAttribute("style")) : 3 === node.nodeType && (isHidden ? (node._stashedText = node.nodeValue, node.nodeValue = "") : node.nodeValue = node._stashedText || "");
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node) if (0 === suspenseInstance) break;
			else suspenseInstance--;
			else "$" !== node && "$?" !== node && "$~" !== node && "$!" !== node || suspenseInstance++;
			node = nextNode;
		} while (node);
	}
	function applyViewTransitionName(instance, name, className) {
		name = CSS.escape(name) !== name ? "r-" + btoa(name).replace(/=/g, "") : name;
		instance.style.viewTransitionName = name;
		null != className && (instance.style.viewTransitionClass = className);
		className = getComputedStyle(instance);
		if ("inline" === className.display) {
			name = instance.getClientRects();
			if (1 === name.length) var JSCompiler_inline_result = 1;
			else for (var i = JSCompiler_inline_result = 0; i < name.length; i++) {
				var rect = name[i];
				0 < rect.width && 0 < rect.height && JSCompiler_inline_result++;
			}
			1 === JSCompiler_inline_result && (instance = instance.style, instance.display = 1 === name.length ? "inline-block" : "block", instance.marginTop = "-" + className.paddingTop, instance.marginBottom = "-" + className.paddingBottom);
		}
	}
	function restoreViewTransitionName(instance, props) {
		instance = instance.style;
		props = props.style;
		var viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionName") ? props.viewTransitionName : props.hasOwnProperty("view-transition-name") ? props["view-transition-name"] : null : null;
		instance.viewTransitionName = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionClass") ? props.viewTransitionClass : props.hasOwnProperty("view-transition-class") ? props["view-transition-class"] : null : null;
		instance.viewTransitionClass = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		"inline-block" === instance.display && (null == props ? instance.display = instance.margin = "" : (viewTransitionName = props.display, instance.display = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, viewTransitionName = props.margin, null != viewTransitionName ? instance.margin = viewTransitionName : (viewTransitionName = props.hasOwnProperty("marginTop") ? props.marginTop : props["margin-top"], instance.marginTop = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, props = props.hasOwnProperty("marginBottom") ? props.marginBottom : props["margin-bottom"], instance.marginBottom = null == props || "boolean" === typeof props ? "" : props)));
	}
	function createMeasurement(rect, computedStyle, element) {
		element = element.ownerDocument.defaultView;
		return {
			rect,
			abs: "absolute" === computedStyle.position || "fixed" === computedStyle.position,
			clip: "none" !== computedStyle.clipPath || "visible" !== computedStyle.overflow || "none" !== computedStyle.filter || "none" !== computedStyle.mask || "none" !== computedStyle.mask || "0px" !== computedStyle.borderRadius,
			view: 0 <= rect.bottom && 0 <= rect.right && rect.top <= element.innerHeight && rect.left <= element.innerWidth
		};
	}
	function measureInstance(instance) {
		return createMeasurement(instance.getBoundingClientRect(), getComputedStyle(instance), instance);
	}
	function measureClonedInstance(instance) {
		var measuredRect = instance.getBoundingClientRect();
		measuredRect = new DOMRect(measuredRect.x + 2e4, measuredRect.y + 2e4, measuredRect.width, measuredRect.height);
		var computedStyle = getComputedStyle(instance);
		return createMeasurement(measuredRect, computedStyle, instance);
	}
	function forceLayout(ownerDocument) {
		return ownerDocument.documentElement.clientHeight;
	}
	function waitForImageToLoad(resolve) {
		this.addEventListener("load", resolve);
		this.addEventListener("error", resolve);
	}
	function startViewTransition(suspendedState, rootContainer, transitionTypes, mutationCallback, layoutCallback, afterMutationCallback, spawnedWorkCallback, passiveCallback, errorCallback) {
		var ownerDocument = 9 === rootContainer.nodeType ? rootContainer : rootContainer.ownerDocument;
		try {
			var transition = ownerDocument.startViewTransition({
				update: function() {
					var ownerWindow = ownerDocument.defaultView, pendingNavigation = ownerWindow.navigation && ownerWindow.navigation.transition, previousFontLoadingStatus = ownerDocument.fonts.status;
					mutationCallback();
					var blockingPromises = [];
					"loaded" === previousFontLoadingStatus && (forceLayout(ownerDocument), "loading" === ownerDocument.fonts.status && blockingPromises.push(ownerDocument.fonts.ready));
					previousFontLoadingStatus = blockingPromises.length;
					if (null !== suspendedState) for (var suspenseyImages = suspendedState.suspenseyImages, imgBytes = 0, i = 0; i < suspenseyImages.length; i++) {
						var suspenseyImage = suspenseyImages[i];
						if (!suspenseyImage.complete) {
							var rect = suspenseyImage.getBoundingClientRect();
							if (0 < rect.bottom && 0 < rect.right && rect.top < ownerWindow.innerHeight && rect.left < ownerWindow.innerWidth) {
								imgBytes += estimateImageBytes(suspenseyImage);
								if (imgBytes > estimatedBytesWithinLimit) {
									blockingPromises.length = previousFontLoadingStatus;
									break;
								}
								suspenseyImage = new Promise(waitForImageToLoad.bind(suspenseyImage));
								blockingPromises.push(suspenseyImage);
							}
						}
					}
					if (0 < blockingPromises.length) return ownerWindow = Promise.race([Promise.all(blockingPromises), new Promise(function(resolve) {
						return setTimeout(resolve, 500);
					})]).then(layoutCallback, layoutCallback), (pendingNavigation ? Promise.allSettled([pendingNavigation.finished, ownerWindow]) : ownerWindow).then(afterMutationCallback, afterMutationCallback);
					layoutCallback();
					if (pendingNavigation) return pendingNavigation.finished.then(afterMutationCallback, afterMutationCallback);
					afterMutationCallback();
				},
				types: transitionTypes
			});
			ownerDocument.__reactViewTransition = transition;
			var viewTransitionAnimations = [];
			transition.ready.then(function() {
				for (var animations = ownerDocument.documentElement.getAnimations({ subtree: !0 }), i = 0; i < animations.length; i++) {
					var animation = animations[i], effect = animation.effect, pseudoElement = effect.pseudoElement;
					if (null != pseudoElement && pseudoElement.startsWith("::view-transition")) {
						viewTransitionAnimations.push(animation);
						animation = effect.getKeyframes();
						for (var height = pseudoElement = void 0, unchangedDimensions = !0, j = 0; j < animation.length; j++) {
							var keyframe = animation[j], w = keyframe.width;
							if (void 0 === pseudoElement) pseudoElement = w;
							else if (pseudoElement !== w) {
								unchangedDimensions = !1;
								break;
							}
							w = keyframe.height;
							if (void 0 === height) height = w;
							else if (height !== w) {
								unchangedDimensions = !1;
								break;
							}
							delete keyframe.width;
							delete keyframe.height;
							"none" === keyframe.transform && delete keyframe.transform;
						}
						unchangedDimensions && void 0 !== pseudoElement && void 0 !== height && (effect.setKeyframes(animation), unchangedDimensions = getComputedStyle(effect.target, effect.pseudoElement), unchangedDimensions.width !== pseudoElement || unchangedDimensions.height !== height) && (unchangedDimensions = animation[0], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, unchangedDimensions = animation[animation.length - 1], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, effect.setKeyframes(animation));
					}
				}
				spawnedWorkCallback();
			}, function(error) {
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				try {
					if ("object" === typeof error && null !== error) switch (error.name) {
						case "InvalidStateError": if ("View transition was skipped because document visibility state is hidden." === error.message || "Skipping view transition because document visibility state has become hidden." === error.message || "Skipping view transition because viewport size changed." === error.message || "Transition was aborted because of invalid state" === error.message) error = null;
					}
					null !== error && errorCallback(error);
				} finally {
					mutationCallback(), layoutCallback(), spawnedWorkCallback();
				}
			});
			transition.finished.finally(function() {
				for (var i = 0; i < viewTransitionAnimations.length; i++) viewTransitionAnimations[i].cancel();
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				passiveCallback();
			});
			return transition;
		} catch (x) {
			return mutationCallback(), layoutCallback(), spawnedWorkCallback(), null;
		}
	}
	function ViewTransitionPseudoElement(pseudo, name) {
		this._scope = document.documentElement;
		this._selector = "::view-transition-" + pseudo + "(" + name + ")";
	}
	ViewTransitionPseudoElement.prototype.animate = function(keyframes, options) {
		options = "number" === typeof options ? { duration: options } : assign({}, options);
		options.pseudoElement = this._selector;
		return this._scope.animate(keyframes, options);
	};
	ViewTransitionPseudoElement.prototype.getAnimations = function() {
		for (var scope = this._scope, selector = this._selector, animations = scope.getAnimations({ subtree: !0 }), result = [], i = 0; i < animations.length; i++) {
			var effect = animations[i].effect;
			null !== effect && effect.target === scope && effect.pseudoElement === selector && result.push(animations[i]);
		}
		return result;
	};
	ViewTransitionPseudoElement.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	};
	function createViewTransitionInstance(name) {
		return {
			name,
			group: new ViewTransitionPseudoElement("group", name),
			imagePair: new ViewTransitionPseudoElement("image-pair", name),
			old: new ViewTransitionPseudoElement("old", name),
			new: new ViewTransitionPseudoElement("new", name)
		};
	}
	function FragmentInstance(fragmentFiber) {
		this._fragmentFiber = fragmentFiber;
		this._observers = this._eventListeners = null;
	}
	FragmentInstance.prototype.addEventListener = function(type, listener, optionsOrUseCapture) {
		var signal = null, cleanup = null;
		if (null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && (signal = optionsOrUseCapture.signal || null, null !== signal && signal.aborted)) return;
		null === this._eventListeners && (this._eventListeners = []);
		var listeners = this._eventListeners;
		if (-1 === indexOfEventListener(listeners, type, listener, optionsOrUseCapture)) {
			var fragmentInstance = this, attachedListener = listener;
			null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && !0 === optionsOrUseCapture.once && (attachedListener = function(event) {
				fragmentInstance.removeEventListener(type, listener, optionsOrUseCapture);
				"function" === typeof listener ? listener.call(this, event) : listener.handleEvent(event);
			});
			null !== signal && (cleanup = fragmentInstance.removeEventListener.bind(fragmentInstance, type, listener, optionsOrUseCapture), signal.addEventListener("abort", cleanup, { once: !0 }), cleanup = signal.removeEventListener.bind(signal, "abort", cleanup));
			signal = getAttachOptions(optionsOrUseCapture);
			listeners.push({
				type,
				listener,
				optionsOrUseCapture,
				attachedListener,
				cleanup
			});
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, addEventListenerToChild, type, attachedListener, signal);
		}
		this._eventListeners = listeners;
	};
	function addEventListenerToChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).addEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	FragmentInstance.prototype.removeEventListener = function(type, listener, optionsOrUseCapture) {
		var listeners = this._eventListeners;
		if (null !== listeners && (listener = indexOfEventListener(listeners, type, listener, optionsOrUseCapture), -1 !== listener)) {
			var _listeners$index = listeners[listener];
			optionsOrUseCapture = _listeners$index.attachedListener;
			var cleanup = _listeners$index.cleanup;
			_listeners$index = getAttachOptions(_listeners$index.optionsOrUseCapture);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, removeEventListenerFromChild, type, optionsOrUseCapture, _listeners$index);
			listeners.splice(listener, 1);
			null !== cleanup && cleanup();
		}
	};
	function removeEventListenerFromChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).removeEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	function getAttachOptions(opts) {
		return null != opts && "boolean" !== typeof opts && (!0 === opts.once || opts.signal instanceof AbortSignal) ? {
			capture: opts.capture,
			passive: opts.passive
		} : opts;
	}
	function normalizeListenerOptions(opts) {
		return null == opts ? "c=0" : "boolean" === typeof opts ? "c=" + (opts ? "1" : "0") : "c=" + (opts.capture ? "1" : "0");
	}
	function indexOfEventListener(eventListeners, type, listener, optionsOrUseCapture) {
		if (0 === eventListeners.length) return -1;
		optionsOrUseCapture = normalizeListenerOptions(optionsOrUseCapture);
		for (var i = 0; i < eventListeners.length; i++) {
			var item = eventListeners[i];
			if (item.type === type && item.listener === listener && normalizeListenerOptions(item.optionsOrUseCapture) === optionsOrUseCapture) return i;
		}
		return -1;
	}
	FragmentInstance.prototype.dispatchEvent = function(event) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return !0;
		parentHostFiber = getInstanceFromHostFiber(parentHostFiber);
		var eventListeners = this._eventListeners;
		if (null !== eventListeners && 0 < eventListeners.length || !event.bubbles) {
			var temp = 9 === parentHostFiber.nodeType ? parentHostFiber.createComment("") : document.createTextNode("");
			if (eventListeners) for (var i = 0; i < eventListeners.length; i++) {
				var _eventListeners$i = eventListeners[i];
				temp.addEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			}
			parentHostFiber.appendChild(temp);
			event = temp.dispatchEvent(event);
			if (eventListeners) for (i = 0; i < eventListeners.length; i++) _eventListeners$i = eventListeners[i], temp.removeEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			parentHostFiber.removeChild(temp);
			return event;
		}
		return parentHostFiber.dispatchEvent(event);
	};
	FragmentInstance.prototype.focus = function(focusOptions) {
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, setFocusOnFiberIfFocusable, focusOptions, void 0, void 0);
	};
	function setFocusOnFiberIfFocusable(fiber, focusOptions) {
		if (6 === fiber.tag) return !1;
		fiber = getInstanceFromHostFiber(fiber);
		return setFocusIfFocusable(fiber, focusOptions);
	}
	FragmentInstance.prototype.focusLast = function(focusOptions) {
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, collectChildren, children, void 0, void 0);
		for (var i = children.length - 1; 0 <= i && !setFocusOnFiberIfFocusable(children[i], focusOptions); i--);
	};
	function collectChildren(child, collection) {
		collection.push(child);
		return !1;
	}
	FragmentInstance.prototype.blur = function() {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		null !== parentHostFiber && (parentHostFiber = getInstanceFromHostFiber(parentHostFiber), parentHostFiber = getOwnerDocumentFromRootContainer(parentHostFiber).activeElement, null !== parentHostFiber && traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, blurActiveElementWithinFragment, parentHostFiber, void 0, void 0));
	};
	function blurActiveElementWithinFragment(child, activeElement) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		return child === activeElement || child.contains(activeElement) ? (activeElement.blur(), !0) : !1;
	}
	FragmentInstance.prototype.observeUsing = function(observer) {
		null === this._observers && (this._observers = /* @__PURE__ */ new Set());
		this._observers.add(observer);
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, observeChild, observer, void 0, void 0);
	};
	function observeChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.observe(child);
		return !1;
	}
	FragmentInstance.prototype.unobserveUsing = function(observer) {
		var observers = this._observers;
		if (null !== observers && observers.has(observer)) {
			observers.delete(observer);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, unobserveChild, observer, void 0, void 0);
			for (var i = observers = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				pending.fragmentInstance === this && pending.observer === observer ? observer.unobserve(pending.instance) : pendingIntersectionUnobserves[observers++] = pending;
			}
			pendingIntersectionUnobserves.length = observers;
		}
	};
	function unobserveChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.unobserve(child);
		return !1;
	}
	var pendingIntersectionUnobserves = [];
	var intersectionUnobserveScheduled = !1;
	function schedulePendingIntersectionUnobserve(fragmentInstance, observer, instance) {
		pendingIntersectionUnobserves.push({
			fragmentInstance,
			observer,
			instance
		});
		intersectionUnobserveScheduled || (intersectionUnobserveScheduled = !0, requestPostPaintCallback(function() {
			intersectionUnobserveScheduled = !1;
			var pending = pendingIntersectionUnobserves;
			pendingIntersectionUnobserves = [];
			for (var i = 0; i < pending.length; i++) {
				var item = pending[i];
				item.observer.unobserve(item.instance);
			}
		}));
	}
	FragmentInstance.prototype.getClientRects = function() {
		var rects = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectClientRects, rects, void 0, void 0);
		return rects;
	};
	function collectClientRects(child, rects) {
		if (6 === child.tag) {
			child = child.stateNode;
			var range = child.ownerDocument.createRange();
			range.selectNodeContents(child);
			rects.push.apply(rects, range.getClientRects());
		} else child = getInstanceFromHostFiber(child), rects.push.apply(rects, child.getClientRects());
		return !1;
	}
	FragmentInstance.prototype.getRootNode = function(getRootNodeOptions) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		return null === parentHostFiber ? this : getInstanceFromHostFiber(parentHostFiber).getRootNode(getRootNodeOptions);
	};
	FragmentInstance.prototype.compareDocumentPosition = function(otherNode) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var parentHostInstance = getInstanceFromHostFiber(parentHostFiber);
		if (0 === children.length) {
			children = parentHostInstance;
			if (fiberIsPortaledIntoHost(this._fragmentFiber)) {
				a: {
					for (parentHostFiber = this._fragmentFiber.return; null !== parentHostFiber;) {
						if (4 === parentHostFiber.tag) {
							parentHostFiber = parentHostFiber.stateNode.containerInfo;
							break a;
						}
						if (3 === parentHostFiber.tag || 5 === parentHostFiber.tag || 27 === parentHostFiber.tag) break;
						parentHostFiber = parentHostFiber.return;
					}
					parentHostFiber = null;
				}
				null != parentHostFiber && (children = parentHostFiber);
			}
			parentHostFiber = this._fragmentFiber;
			var result = parentHostInstance = children.compareDocumentPosition(otherNode);
			children === otherNode ? result = Node.DOCUMENT_POSITION_CONTAINS : parentHostInstance & Node.DOCUMENT_POSITION_CONTAINED_BY && (children = getFragmentInstanceOrTextInstanceSiblings(parentHostFiber)[1], null === children ? result = Node.DOCUMENT_POSITION_PRECEDING : (otherNode = getInstanceFromHostFiber(children).compareDocumentPosition(otherNode), result = 0 === otherNode || otherNode & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING));
			return result |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		parentHostFiber = getInstanceFromHostFiber(children[0]);
		result = getInstanceFromHostFiber(children[children.length - 1]);
		var parentHostInstanceFromDOM = fiberIsPortaledIntoHost(this._fragmentFiber) ? parentHostFiber.parentElement : parentHostInstance;
		if (null == parentHostInstanceFromDOM) return Node.DOCUMENT_POSITION_DISCONNECTED;
		parentHostInstance = parentHostInstanceFromDOM.compareDocumentPosition(parentHostFiber) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		parentHostInstanceFromDOM = parentHostInstanceFromDOM.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var firstResult = parentHostFiber.compareDocumentPosition(otherNode), lastResult = result.compareDocumentPosition(otherNode), otherNodeIsWithinFirstOrLastChild = firstResult & Node.DOCUMENT_POSITION_CONTAINED_BY || lastResult & Node.DOCUMENT_POSITION_CONTAINED_BY;
		lastResult = parentHostInstance && parentHostInstanceFromDOM && firstResult & Node.DOCUMENT_POSITION_FOLLOWING && lastResult & Node.DOCUMENT_POSITION_PRECEDING;
		parentHostFiber = parentHostInstance && parentHostFiber === otherNode || parentHostInstanceFromDOM && result === otherNode || otherNodeIsWithinFirstOrLastChild || lastResult ? Node.DOCUMENT_POSITION_CONTAINED_BY : !parentHostInstance && parentHostFiber === otherNode || !parentHostInstanceFromDOM && result === otherNode ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : firstResult;
		return parentHostFiber & Node.DOCUMENT_POSITION_DISCONNECTED || parentHostFiber & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || validateDocumentPositionWithFiberTree(parentHostFiber, this._fragmentFiber, children[0], children[children.length - 1], otherNode) ? parentHostFiber : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	};
	function validateDocumentPositionWithFiberTree(documentPosition, fragmentFiber, precedingBoundaryFiber, followingBoundaryFiber, otherNode) {
		var otherFiber = getClosestInstanceFromNode(otherNode);
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINED_BY) {
			if (precedingBoundaryFiber = !!otherFiber) a: {
				for (; null !== otherFiber;) {
					if (7 === otherFiber.tag && (otherFiber === fragmentFiber || otherFiber.alternate === fragmentFiber)) {
						precedingBoundaryFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				precedingBoundaryFiber = !1;
			}
			return precedingBoundaryFiber;
		}
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINS) {
			if (null === otherFiber) return otherFiber = otherNode.ownerDocument, otherNode === otherFiber || otherNode === otherFiber.documentElement || otherNode === otherFiber.body;
			a: {
				otherFiber = fragmentFiber;
				for (fragmentFiber = getFragmentParentInstanceOrContainerFiber(fragmentFiber); null !== otherFiber;) {
					if (!(5 !== otherFiber.tag && 3 !== otherFiber.tag && 27 !== otherFiber.tag || otherFiber !== fragmentFiber && otherFiber.alternate !== fragmentFiber)) {
						otherFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				otherFiber = !1;
			}
			return otherFiber;
		}
		return documentPosition & Node.DOCUMENT_POSITION_PRECEDING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === precedingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(precedingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberPrecedingCheck, otherFiber, precedingBoundaryFiber), otherFiber = searchTarget, searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : documentPosition & Node.DOCUMENT_POSITION_FOLLOWING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === followingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(followingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberFollowingCheck, otherFiber, followingBoundaryFiber), otherFiber = searchTarget, searchBoundary = searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : !1;
	}
	function scrollTextNodeIntoView(textNode, resolvedAlignToTop) {
		var range = textNode.ownerDocument.createRange();
		range.selectNodeContents(textNode);
		textNode = range.getBoundingClientRect();
		window.scrollTo(window.scrollX + textNode.left, resolvedAlignToTop ? window.scrollY + textNode.top : window.scrollY + textNode.bottom - window.innerHeight);
	}
	FragmentInstance.prototype.scrollIntoView = function(alignToTop) {
		if ("object" === typeof alignToTop) throw Error(formatProdErrorMessage(566));
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var resolvedAlignToTop = !1 !== alignToTop;
		if (0 === children.length) {
			var hostSiblings = getFragmentInstanceOrTextInstanceSiblings(this._fragmentFiber);
			hostSiblings = resolvedAlignToTop ? hostSiblings[1] || hostSiblings[0] || getFragmentParentInstanceOrContainerFiber(this._fragmentFiber) : hostSiblings[0] || hostSiblings[1];
			if (null === hostSiblings) return;
			if (6 === hostSiblings.tag) {
				alignToTop = getInstanceFromHostFiber(hostSiblings);
				scrollTextNodeIntoView(alignToTop, resolvedAlignToTop);
				return;
			}
			hostSiblings = getInstanceFromHostFiber(hostSiblings);
			if (9 !== hostSiblings.nodeType) {
				if (11 === hostSiblings.nodeType) {
					resolvedAlignToTop = "host" in hostSiblings ? hostSiblings.host : null;
					null !== resolvedAlignToTop && resolvedAlignToTop.scrollIntoView(alignToTop);
					return;
				}
				hostSiblings.scrollIntoView(alignToTop);
			}
		}
		for (hostSiblings = resolvedAlignToTop ? children.length - 1 : 0; hostSiblings !== (resolvedAlignToTop ? -1 : children.length);) {
			var child = children[hostSiblings];
			6 === child.tag ? (child = getInstanceFromHostFiber(child), scrollTextNodeIntoView(child, resolvedAlignToTop)) : getInstanceFromHostFiber(child).scrollIntoView(alignToTop);
			hostSiblings += resolvedAlignToTop ? -1 : 1;
		}
	};
	function addFragmentHandleToFiber(child, fragmentInstance) {
		child = getInstanceFromHostFiber(child);
		addFragmentHandleToInstance(child, fragmentInstance);
		return !1;
	}
	function addFragmentHandleToInstance(instance, fragmentInstance) {
		instance.reactFragments ??= /* @__PURE__ */ new Set();
		instance.reactFragments.add(fragmentInstance);
	}
	function commitNewChildToFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i$jscomp$0 = 0; i$jscomp$0 < eventListeners.length; i$jscomp$0++) {
			var _eventListeners$i3 = eventListeners[i$jscomp$0];
			childInstance.addEventListener(_eventListeners$i3.type, _eventListeners$i3.attachedListener, getAttachOptions(_eventListeners$i3.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			for (var writeIdx = 0, i = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				if (pending.fragmentInstance !== fragmentInstance || pending.observer !== observer || pending.instance !== childInstance) pendingIntersectionUnobserves[writeIdx++] = pending;
			}
			pendingIntersectionUnobserves.length = writeIdx;
			observer.observe(childInstance);
		}), addFragmentHandleToInstance(childInstance, fragmentInstance));
	}
	function deleteChildFromFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i = 0; i < eventListeners.length; i++) {
			var _eventListeners$i4 = eventListeners[i];
			childInstance.removeEventListener(_eventListeners$i4.type, _eventListeners$i4.attachedListener, getAttachOptions(_eventListeners$i4.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			"string" === typeof observer.rootMargin ? schedulePendingIntersectionUnobserve(fragmentInstance, observer, childInstance) : observer.unobserve(childInstance);
		}), null != childInstance.reactFragments && childInstance.reactFragments.delete(fragmentInstance));
	}
	function clearContainerSparingly(container) {
		var nextNode = container.firstChild;
		nextNode && 10 === nextNode.nodeType && (nextNode = nextNode.nextSibling);
		for (; nextNode;) {
			var node = nextNode;
			nextNode = nextNode.nextSibling;
			switch (node.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					clearContainerSparingly(node);
					detachDeletedInstance(node);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if ("stylesheet" === node.rel.toLowerCase()) continue;
			}
			container.removeChild(node);
		}
	}
	function canHydrateInstance(instance, type, props, inRootOrSingleton) {
		for (; 1 === instance.nodeType;) {
			var anyProps = props;
			if (instance.nodeName.toLowerCase() !== type.toLowerCase()) {
				if (!inRootOrSingleton && ("INPUT" !== instance.nodeName || "hidden" !== instance.type)) break;
			} else if (!inRootOrSingleton) if ("input" === type && "hidden" === instance.type) {
				var name = null == anyProps.name ? null : "" + anyProps.name;
				if ("hidden" === anyProps.type && instance.getAttribute("name") === name) return instance;
			} else return instance;
			else if (!instance[internalHoistableMarker]) switch (type) {
				case "meta":
					if (!instance.hasAttribute("itemprop")) break;
					return instance;
				case "link":
					name = instance.getAttribute("rel");
					if ("stylesheet" === name && instance.hasAttribute("data-precedence")) break;
					else if (name !== anyProps.rel || instance.getAttribute("href") !== (null == anyProps.href || "" === anyProps.href ? null : anyProps.href) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin) || instance.getAttribute("title") !== (null == anyProps.title ? null : anyProps.title)) break;
					return instance;
				case "style":
					if (instance.hasAttribute("data-precedence")) break;
					return instance;
				case "script":
					name = instance.getAttribute("src");
					if ((name !== (null == anyProps.src ? null : anyProps.src) || instance.getAttribute("type") !== (null == anyProps.type ? null : anyProps.type) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin)) && name && instance.hasAttribute("async") && !instance.hasAttribute("itemprop")) break;
					return instance;
				default: return instance;
			}
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) break;
		}
		return null;
	}
	function canHydrateTextInstance(instance, text, inRootOrSingleton) {
		if ("" === text) return null;
		for (; 3 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function canHydrateHydrationBoundary(instance, inRootOrSingleton) {
		for (; 8 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function isSuspenseInstancePending(instance) {
		return "$?" === instance.data || "$~" === instance.data;
	}
	function isSuspenseInstanceFallback(instance) {
		return "$!" === instance.data || "$?" === instance.data && "loading" !== instance.ownerDocument.readyState;
	}
	function registerSuspenseInstanceRetry(instance, callback) {
		var ownerDocument = instance.ownerDocument;
		if ("$~" === instance.data) instance._reactRetry = callback;
		else if ("$?" !== instance.data || "loading" !== ownerDocument.readyState) callback();
		else {
			var listener = function() {
				callback();
				ownerDocument.removeEventListener("DOMContentLoaded", listener);
			};
			ownerDocument.addEventListener("DOMContentLoaded", listener);
			instance._reactRetry = listener;
		}
	}
	function getNextHydratable(node) {
		for (; null != node; node = node.nextSibling) {
			var nodeType = node.nodeType;
			if (1 === nodeType || 3 === nodeType) break;
			if (8 === nodeType) {
				nodeType = node.data;
				if ("$" === nodeType || "$!" === nodeType || "$?" === nodeType || "$~" === nodeType || "&" === nodeType || "F!" === nodeType || "F" === nodeType) break;
				if ("/$" === nodeType || "/&" === nodeType) return null;
			}
		}
		return node;
	}
	var previousHydratableOnEnteringScopedSingleton = null;
	function getNextHydratableInstanceAfterHydrationBoundary(hydrationInstance) {
		hydrationInstance = hydrationInstance.nextSibling;
		for (var depth = 0; hydrationInstance;) {
			if (8 === hydrationInstance.nodeType) {
				var data = hydrationInstance.data;
				if ("/$" === data || "/&" === data) {
					if (0 === depth) return getNextHydratable(hydrationInstance.nextSibling);
					depth--;
				} else "$" !== data && "$!" !== data && "$?" !== data && "$~" !== data && "&" !== data || depth++;
			}
			hydrationInstance = hydrationInstance.nextSibling;
		}
		return null;
	}
	function getParentHydrationBoundary(targetInstance) {
		targetInstance = targetInstance.previousSibling;
		for (var depth = 0; targetInstance;) {
			if (8 === targetInstance.nodeType) {
				var data = targetInstance.data;
				if ("$" === data || "$!" === data || "$?" === data || "$~" === data || "&" === data) {
					if (0 === depth) return targetInstance;
					depth--;
				} else "/$" !== data && "/&" !== data || depth++;
			}
			targetInstance = targetInstance.previousSibling;
		}
		return null;
	}
	function setFocusIfFocusable(node, focusOptions) {
		function handleFocus() {
			didFocus = !0;
		}
		if (node.ownerDocument.activeElement === node) return !0;
		var didFocus = !1;
		try {
			node.ownerDocument.addEventListener("focus", handleFocus, !0), (node.focus || HTMLElement.prototype.focus).call(node, focusOptions);
		} finally {
			node.ownerDocument.removeEventListener("focus", handleFocus, !0);
		}
		return didFocus;
	}
	function requestPostPaintCallback(callback) {
		localRequestAnimationFrame(function() {
			localRequestAnimationFrame(function(time) {
				return callback(time);
			});
		});
	}
	function resolveSingletonInstance(type, props, rootContainerInstance) {
		props = getOwnerDocumentFromRootContainer(rootContainerInstance);
		switch (type) {
			case "html":
				type = props.documentElement;
				if (!type) throw Error(formatProdErrorMessage(452));
				return type;
			case "head":
				type = props.head;
				if (!type) throw Error(formatProdErrorMessage(453));
				return type;
			case "body":
				type = props.body;
				if (!type) throw Error(formatProdErrorMessage(454));
				return type;
			default: throw Error(formatProdErrorMessage(451));
		}
	}
	function releaseSingletonInstance(instance, type, props) {
		for (var propKey in props) {
			var propValue = props[propKey];
			props.hasOwnProperty(propKey) && null != propValue && setProp(instance, type, propKey, null, emptyProps, propValue);
		}
		null != props.dangerouslySetInnerHTML && (instance.textContent = "");
		instance.onclick === noop$1 && (instance.onclick = null);
		detachDeletedInstance(instance);
	}
	function clearSingletonPreambleContribution(instance) {
		for (var attributes = instance.attributes; attributes.length;) instance.removeAttributeNode(attributes[0]);
		detachDeletedInstance(instance);
	}
	var preloadPropsMap = /* @__PURE__ */ new Map();
	var preconnectsSet = /* @__PURE__ */ new Set();
	function getHoistableRoot(container) {
		if ("function" === typeof container.getRootNode) {
			var rootNode = container.getRootNode();
			if (9 === rootNode.nodeType || 11 === rootNode.nodeType) return rootNode;
		}
		return 9 === container.nodeType ? container : container.ownerDocument;
	}
	var previousDispatcher = ReactDOMSharedInternals.d;
	ReactDOMSharedInternals.d = {
		f: flushSyncWork,
		r: requestFormReset,
		D: prefetchDNS,
		C: preconnect,
		L: preload,
		m: preloadModule,
		X: preinitScript,
		S: preinitStyle,
		M: preinitModuleScript
	};
	function flushSyncWork() {
		var previousWasRendering = previousDispatcher.f(), wasRendering = flushSyncWork$1();
		return previousWasRendering || wasRendering;
	}
	function requestFormReset(form) {
		var formInst = getInstanceFromNode(form);
		null !== formInst && 5 === formInst.tag && "form" === formInst.type ? requestFormReset$1(formInst) : previousDispatcher.r(form);
	}
	var globalDocument = "undefined" === typeof document ? null : document;
	function preconnectAs(rel, href, crossOrigin) {
		var ownerDocument = globalDocument;
		if (ownerDocument && "string" === typeof href && href) {
			var limitedEscapedHref = escapeSelectorAttributeValueInsideDoubleQuotes(href);
			limitedEscapedHref = "link[rel=\"" + rel + "\"][href=\"" + limitedEscapedHref + "\"]";
			"string" === typeof crossOrigin && (limitedEscapedHref += "[crossorigin=\"" + crossOrigin + "\"]");
			preconnectsSet.has(limitedEscapedHref) || (preconnectsSet.add(limitedEscapedHref), rel = {
				rel,
				crossOrigin,
				href
			}, null === ownerDocument.querySelector(limitedEscapedHref) && (href = ownerDocument.createElement("link"), setInitialProperties(href, "link", rel), markNodeAsHoistable(href), ownerDocument.head.appendChild(href)));
		}
	}
	function prefetchDNS(href) {
		previousDispatcher.D(href);
		preconnectAs("dns-prefetch", href, null);
	}
	function preconnect(href, crossOrigin) {
		previousDispatcher.C(href, crossOrigin);
		preconnectAs("preconnect", href, crossOrigin);
	}
	function preload(href, as, options) {
		previousDispatcher.L(href, as, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href && as) {
			var preloadSelector = "link[rel=\"preload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"]";
			"image" === as ? options && options.imageSrcSet ? (preloadSelector += "[imagesrcset=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSrcSet) + "\"]", "string" === typeof options.imageSizes && (preloadSelector += "[imagesizes=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSizes) + "\"]")) : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]" : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]";
			var key = preloadSelector;
			switch (as) {
				case "style":
					key = getStyleKey(href);
					break;
				case "script": key = getScriptKey(href);
			}
			if (!(preloadPropsMap.has(key) || (href = assign({
				rel: "preload",
				href: "image" === as && options && options.imageSrcSet ? void 0 : href,
				as
			}, options), preloadPropsMap.set(key, href), null !== ownerDocument.querySelector(preloadSelector) || "style" === as && ownerDocument.querySelector(getStylesheetSelectorFromKey(key)) || "script" === as && ownerDocument.querySelector(getScriptSelectorFromKey(key))))) {
				var instance = ownerDocument.createElement("link");
				setInitialProperties(instance, "link", href);
				"style" === as && (instance[internalLoadPendingKey] = !0, instance.onload = instance.onerror = function() {
					clearPendingLoadOnNode(instance);
				});
				markNodeAsHoistable(instance);
				ownerDocument.head.appendChild(instance);
			}
		}
	}
	function preloadModule(href, options) {
		previousDispatcher.m(href, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var as = options && "string" === typeof options.as ? options.as : "script", preloadSelector = "link[rel=\"modulepreload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"][href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]", key = preloadSelector;
			switch (as) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": key = getScriptKey(href);
			}
			if (!preloadPropsMap.has(key) && (href = assign({
				rel: "modulepreload",
				href
			}, options), preloadPropsMap.set(key, href), null === ownerDocument.querySelector(preloadSelector))) {
				switch (as) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (ownerDocument.querySelector(getScriptSelectorFromKey(key))) return;
				}
				as = ownerDocument.createElement("link");
				setInitialProperties(as, "link", href);
				markNodeAsHoistable(as);
				ownerDocument.head.appendChild(as);
			}
		}
	}
	function preinitStyle(href, precedence, options) {
		previousDispatcher.S(href, precedence, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var styles = getResourcesFromRoot(ownerDocument).hoistableStyles, key = getStyleKey(href);
			precedence = precedence || "default";
			var resource = styles.get(key);
			if (!resource) {
				var state = {
					loading: 0,
					preload: null
				};
				if (resource = ownerDocument.querySelector(getStylesheetSelectorFromKey(key))) state.loading = 5;
				else {
					href = assign({
						rel: "stylesheet",
						href,
						"data-precedence": precedence
					}, options);
					(options = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(href, options);
					var link = resource = ownerDocument.createElement("link");
					markNodeAsHoistable(link);
					setInitialProperties(link, "link", href);
					link._p = new Promise(function(resolve, reject) {
						link.onload = resolve;
						link.onerror = reject;
					});
					link.addEventListener("load", function() {
						state.loading |= 1;
					});
					link.addEventListener("error", function() {
						state.loading |= 2;
					});
					state.loading |= 4;
					insertStylesheet(resource, precedence, ownerDocument);
				}
				resource = {
					type: "stylesheet",
					instance: resource,
					count: 1,
					state
				};
				styles.set(key, resource);
			}
		}
	}
	function preinitScript(src, options) {
		previousDispatcher.X(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function preinitModuleScript(src, options) {
		previousDispatcher.M(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0,
				type: "module"
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function getResource(type, currentProps, pendingProps, currentResource) {
		var JSCompiler_inline_result = (JSCompiler_inline_result = rootInstanceStackCursor.current) ? getHoistableRoot(JSCompiler_inline_result) : null;
		if (!JSCompiler_inline_result) throw Error(formatProdErrorMessage(446));
		switch (type) {
			case "meta":
			case "title": return null;
			case "style": return "string" === typeof pendingProps.precedence && "string" === typeof pendingProps.href ? (pendingProps = getStyleKey(pendingProps.href), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if ("stylesheet" === pendingProps.rel && "string" === typeof pendingProps.href && "string" === typeof pendingProps.precedence) {
					type = getStyleKey(pendingProps.href);
					var styles$268 = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, resource$269 = styles$268.get(type);
					resource$269 || (JSCompiler_inline_result = JSCompiler_inline_result.ownerDocument || JSCompiler_inline_result, resource$269 = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, styles$268.set(type, resource$269), (styles$268 = JSCompiler_inline_result.querySelector(getStylesheetSelectorFromKey(type))) ? styles$268._p || (resource$269.instance = styles$268, resource$269.state.loading = 5) : (styles$268 = preloadPropsMap.get(type), styles$268 || (styles$268 = {
						rel: "preload",
						as: "style",
						href: pendingProps.href,
						crossOrigin: pendingProps.crossOrigin,
						integrity: pendingProps.integrity,
						media: pendingProps.media,
						hrefLang: pendingProps.hrefLang,
						referrerPolicy: pendingProps.referrerPolicy
					}, preloadPropsMap.set(type, styles$268)), preloadStylesheet(JSCompiler_inline_result, type, styles$268, resource$269.state)));
					if (currentProps && null === currentResource) throw Error(formatProdErrorMessage(528, ""));
					return resource$269;
				}
				if (currentProps && null !== currentResource) throw Error(formatProdErrorMessage(529, ""));
				return null;
			case "script": return currentProps = pendingProps.async, pendingProps = pendingProps.src, "string" === typeof pendingProps && currentProps && "function" !== typeof currentProps && "symbol" !== typeof currentProps ? (pendingProps = getScriptKey(pendingProps), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableScripts, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(formatProdErrorMessage(444, type));
		}
	}
	function getStyleKey(href) {
		return "href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"";
	}
	function getStylesheetSelectorFromKey(key) {
		return "link[rel=\"stylesheet\"][" + key + "]";
	}
	function stylesheetPropsFromRawProps(rawProps) {
		return assign({}, rawProps, {
			"data-precedence": rawProps.precedence,
			precedence: null
		});
	}
	function preloadStylesheet(ownerDocument, key, preloadProps, state) {
		if (key = ownerDocument.querySelector("link[rel=\"preload\"][as=\"style\"][" + key + "]")) {
			if (!0 !== key[internalLoadPendingKey]) {
				state.loading = 1;
				return;
			}
		} else key = ownerDocument.createElement("link"), key[internalLoadPendingKey] = !0, key.onload = key.onerror = clearPendingLoadOnNode.bind(null, key), setInitialProperties(key, "link", preloadProps), markNodeAsHoistable(key), ownerDocument.head.appendChild(key);
		state.preload = key;
		key.addEventListener("load", function() {
			return state.loading |= 1;
		});
		key.addEventListener("error", function() {
			return state.loading |= 2;
		});
	}
	function getScriptKey(src) {
		return "[src=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(src) + "\"]";
	}
	function getScriptSelectorFromKey(key) {
		return "script[async]" + key;
	}
	function acquireResource(hoistableRoot, resource, props) {
		resource.count++;
		if (null === resource.instance) switch (resource.type) {
			case "style":
				var instance = hoistableRoot.querySelector("style[data-href~=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(props.href) + "\"]");
				if (instance) return resource.instance = instance, markNodeAsHoistable(instance), instance;
				var styleProps = assign({}, props, {
					"data-href": props.href,
					"data-precedence": props.precedence,
					href: null,
					precedence: null
				});
				instance = (hoistableRoot.ownerDocument || hoistableRoot).createElement("style");
				markNodeAsHoistable(instance);
				setInitialProperties(instance, "style", styleProps);
				insertStylesheet(instance, props.precedence, hoistableRoot);
				return resource.instance = instance;
			case "stylesheet":
				styleProps = getStyleKey(props.href);
				var instance$274 = hoistableRoot.querySelector(getStylesheetSelectorFromKey(styleProps));
				if (instance$274) return resource.state.loading |= 4, resource.instance = instance$274, markNodeAsHoistable(instance$274), instance$274;
				instance = stylesheetPropsFromRawProps(props);
				(styleProps = preloadPropsMap.get(styleProps)) && adoptPreloadPropsForStylesheet(instance, styleProps);
				instance$274 = (hoistableRoot.ownerDocument || hoistableRoot).createElement("link");
				markNodeAsHoistable(instance$274);
				var linkInstance = instance$274;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance$274, "link", instance);
				resource.state.loading |= 4;
				insertStylesheet(instance$274, props.precedence, hoistableRoot);
				return resource.instance = instance$274;
			case "script":
				instance$274 = getScriptKey(props.src);
				if (styleProps = hoistableRoot.querySelector(getScriptSelectorFromKey(instance$274))) return resource.instance = styleProps, markNodeAsHoistable(styleProps), styleProps;
				instance = props;
				if (styleProps = preloadPropsMap.get(instance$274)) instance = assign({}, props), adoptPreloadPropsForScript(instance, styleProps);
				hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
				styleProps = hoistableRoot.createElement("script");
				markNodeAsHoistable(styleProps);
				setInitialProperties(styleProps, "link", instance);
				hoistableRoot.head.appendChild(styleProps);
				return resource.instance = styleProps;
			case "void": return null;
			default: throw Error(formatProdErrorMessage(443, resource.type));
		}
		else "stylesheet" === resource.type && 0 === (resource.state.loading & 4) && (instance = resource.instance, resource.state.loading |= 4, insertStylesheet(instance, props.precedence, hoistableRoot));
		return resource.instance;
	}
	function insertStylesheet(instance, precedence, root) {
		for (var nodes = root.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), last = nodes.length ? nodes[nodes.length - 1] : null, prior = last, i = 0; i < nodes.length; i++) {
			var node = nodes[i];
			if (node.dataset.precedence === precedence) prior = node;
			else if (prior !== last) break;
		}
		prior ? prior.parentNode.insertBefore(instance, prior.nextSibling) : (precedence = 9 === root.nodeType ? root.head : root, precedence.insertBefore(instance, precedence.firstChild));
	}
	function adoptPreloadPropsForStylesheet(stylesheetProps, preloadProps) {
		stylesheetProps.crossOrigin ??= preloadProps.crossOrigin;
		stylesheetProps.referrerPolicy ??= preloadProps.referrerPolicy;
		stylesheetProps.title ??= preloadProps.title;
	}
	function adoptPreloadPropsForScript(scriptProps, preloadProps) {
		scriptProps.crossOrigin ??= preloadProps.crossOrigin;
		scriptProps.referrerPolicy ??= preloadProps.referrerPolicy;
		scriptProps.integrity ??= preloadProps.integrity;
	}
	var tagCaches = null;
	function getHydratableHoistableCache(type, keyAttribute, ownerDocument) {
		if (null === tagCaches) {
			var cache = /* @__PURE__ */ new Map();
			var caches = tagCaches = /* @__PURE__ */ new Map();
			caches.set(ownerDocument, cache);
		} else caches = tagCaches, cache = caches.get(ownerDocument), cache || (cache = /* @__PURE__ */ new Map(), caches.set(ownerDocument, cache));
		if (cache.has(type)) return cache;
		cache.set(type, null);
		ownerDocument = ownerDocument.getElementsByTagName(type);
		for (caches = 0; caches < ownerDocument.length; caches++) {
			var node = ownerDocument[caches];
			if (!(node[internalHoistableMarker] || node[internalInstanceKey] || "link" === type && "stylesheet" === node.getAttribute("rel")) && "http://www.w3.org/2000/svg" !== node.namespaceURI) {
				var nodeKey = node.getAttribute(keyAttribute) || "";
				nodeKey = type + nodeKey;
				var existing = cache.get(nodeKey);
				existing ? existing.push(node) : cache.set(nodeKey, [node]);
			}
		}
		return cache;
	}
	function mountHoistable(hoistableRoot, type, instance) {
		hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
		hoistableRoot.head.insertBefore(instance, "title" === type ? hoistableRoot.querySelector("head > title") : null);
	}
	function isHostHoistableType(type, props, hostContext) {
		if (1 === hostContext || null != props.itemProp) return !1;
		switch (type) {
			case "meta":
			case "title": return !0;
			case "style":
				if ("string" !== typeof props.precedence || "string" !== typeof props.href || "" === props.href) break;
				return !0;
			case "link":
				if ("string" !== typeof props.rel || "string" !== typeof props.href || "" === props.href || props.onLoad || props.onError) break;
				switch (props.rel) {
					case "stylesheet": return type = props.disabled, "string" === typeof props.precedence && null == type;
					default: return !0;
				}
			case "script": if (props.async && "function" !== typeof props.async && "symbol" !== typeof props.async && !props.onLoad && !props.onError && props.src && "string" === typeof props.src) return !0;
		}
		return !1;
	}
	function maySuspendCommit(type, props) {
		return "img" === type && null != props.src && "" !== props.src && null == props.onLoad && "lazy" !== props.loading;
	}
	function preloadResource(resource) {
		return "stylesheet" === resource.type && 0 === (resource.state.loading & 3) ? !1 : !0;
	}
	function estimateImageBytes(instance) {
		return (instance.width || 100) * (instance.height || 100) * ("number" === typeof devicePixelRatio ? devicePixelRatio : 1) * .25;
	}
	function suspendInstance(state, instance) {
		"function" === typeof instance.decode && (state.imgCount++, instance.complete || (state.imgBytes += estimateImageBytes(instance), state.suspenseyImages.push(instance)), state = onUnsuspendImg.bind(state), instance.decode().then(state, state));
	}
	function suspendResource(state, hoistableRoot, resource, props) {
		if ("stylesheet" === resource.type && ("string" !== typeof props.media || !1 !== matchMedia(props.media).matches) && 0 === (resource.state.loading & 4)) {
			if (null === resource.instance) {
				var key = getStyleKey(props.href), instance = hoistableRoot.querySelector(getStylesheetSelectorFromKey(key));
				if (instance) {
					hoistableRoot = instance._p;
					null !== hoistableRoot && "object" === typeof hoistableRoot && "function" === typeof hoistableRoot.then && (state.count++, state = onUnsuspend.bind(state), hoistableRoot.then(state, state));
					resource.state.loading |= 4;
					resource.instance = instance;
					markNodeAsHoistable(instance);
					return;
				}
				instance = hoistableRoot.ownerDocument || hoistableRoot;
				props = stylesheetPropsFromRawProps(props);
				(key = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(props, key);
				instance = instance.createElement("link");
				markNodeAsHoistable(instance);
				var linkInstance = instance;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance, "link", props);
				resource.instance = instance;
			}
			null === state.stylesheets && (state.stylesheets = /* @__PURE__ */ new Map());
			state.stylesheets.set(resource, hoistableRoot);
			(hoistableRoot = resource.state.preload) && 0 === (resource.state.loading & 3) && (state.count++, resource = onUnsuspend.bind(state), hoistableRoot.addEventListener("load", resource), hoistableRoot.addEventListener("error", resource));
		}
	}
	var estimatedBytesWithinLimit = 0;
	function waitForCommitToBeReady(state, timeoutOffset) {
		state.stylesheets && 0 === state.count && insertSuspendedStylesheets(state, state.stylesheets);
		return 0 < state.count || 0 < state.imgCount ? function(commit) {
			var stylesheetTimer = setTimeout(function() {
				state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets);
				if (state.unsuspend) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, 6e4 + timeoutOffset);
			0 < state.imgBytes && 0 === estimatedBytesWithinLimit && (estimatedBytesWithinLimit = 62500 * estimateBandwidth());
			var imgTimer = setTimeout(function() {
				state.waitingForImages = !1;
				if (0 === state.count && (state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets), state.unsuspend)) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, (state.imgBytes > estimatedBytesWithinLimit ? 50 : 800) + timeoutOffset);
			state.unsuspend = commit;
			return function() {
				state.unsuspend = null;
				clearTimeout(stylesheetTimer);
				clearTimeout(imgTimer);
			};
		} : null;
	}
	function checkIfFullyUnsuspended(state) {
		if (0 === state.count && (0 === state.imgCount || !state.waitingForImages)) {
			if (state.stylesheets) insertSuspendedStylesheets(state, state.stylesheets);
			else if (state.unsuspend) {
				var unsuspend = state.unsuspend;
				state.unsuspend = null;
				unsuspend();
			}
		}
	}
	function onUnsuspend() {
		this.count--;
		checkIfFullyUnsuspended(this);
	}
	function onUnsuspendImg() {
		this.imgCount--;
		checkIfFullyUnsuspended(this);
	}
	var precedencesByRoot = null;
	function insertSuspendedStylesheets(state, resources) {
		state.stylesheets = null;
		null !== state.unsuspend && (state.count++, precedencesByRoot = /* @__PURE__ */ new Map(), resources.forEach(insertStylesheetIntoRoot, state), precedencesByRoot = null, onUnsuspend.call(state));
	}
	function insertStylesheetIntoRoot(root, resource) {
		if (!(resource.state.loading & 4)) {
			var precedences = precedencesByRoot.get(root);
			if (precedences) var last = precedences.get(null);
			else {
				precedences = /* @__PURE__ */ new Map();
				precedencesByRoot.set(root, precedences);
				for (var nodes = root.querySelectorAll("link[data-precedence],style[data-precedence]"), i = 0; i < nodes.length; i++) {
					var node = nodes[i];
					if ("LINK" === node.nodeName || "not all" !== node.getAttribute("media")) precedences.set(node.dataset.precedence, node), last = node;
				}
				last && precedences.set(null, last);
			}
			nodes = resource.instance;
			node = nodes.getAttribute("data-precedence");
			i = precedences.get(node) || last;
			i === last && precedences.set(null, nodes);
			precedences.set(node, nodes);
			this.count++;
			last = onUnsuspend.bind(this);
			nodes.addEventListener("load", last);
			nodes.addEventListener("error", last);
			i ? i.parentNode.insertBefore(nodes, i.nextSibling) : (root = 9 === root.nodeType ? root.head : root, root.insertBefore(nodes, root.firstChild));
			resource.state.loading |= 4;
		}
	}
	var HostTransitionContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Provider: null,
		Consumer: null,
		_currentValue: sharedNotPendingObject,
		_currentValue2: sharedNotPendingObject,
		_threadCount: 0
	};
	function FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) {
		this.tag = 1;
		this.containerInfo = containerInfo;
		this.pingCache = this.current = this.pendingChildren = null;
		this.timeoutHandle = -1;
		this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null;
		this.callbackPriority = 0;
		this.expirationTimes = createLaneMap(-1);
		this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
		this.entanglements = createLaneMap(0);
		this.hiddenUpdates = createLaneMap(null);
		this.identifierPrefix = identifierPrefix;
		this.onUncaughtError = onUncaughtError;
		this.onCaughtError = onCaughtError;
		this.onRecoverableError = onRecoverableError;
		this.pooledCache = null;
		this.pooledCacheLanes = 0;
		this.formState = formState;
		this.transitionTypes = null;
		this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function createFiberRoot(containerInfo, tag, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
		containerInfo = new FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState);
		tag = 1;
		!0 === isStrictMode && (tag |= 24);
		isStrictMode = createFiberImplClass(3, null, null, tag);
		containerInfo.current = isStrictMode;
		isStrictMode.stateNode = containerInfo;
		tag = createCache();
		tag.refCount++;
		containerInfo.pooledCache = tag;
		tag.refCount++;
		isStrictMode.memoizedState = {
			element: initialChildren,
			isDehydrated: hydrate,
			cache: tag
		};
		initializeUpdateQueue(isStrictMode);
		return containerInfo;
	}
	function getContextForSubtree(parentComponent) {
		if (!parentComponent) return emptyContextObject;
		parentComponent = emptyContextObject;
		return parentComponent;
	}
	function updateContainerImpl(rootFiber, lane, element, container, parentComponent, callback) {
		parentComponent = getContextForSubtree(parentComponent);
		null === container.context ? container.context = parentComponent : container.pendingContext = parentComponent;
		container = createUpdate(lane);
		container.payload = { element };
		callback = void 0 === callback ? null : callback;
		null !== callback && (container.callback = callback);
		element = enqueueUpdate(rootFiber, container, lane);
		null !== element && (scheduleUpdateOnFiber(element, rootFiber, lane), entangleTransitions(element, rootFiber, lane));
	}
	function markRetryLaneImpl(fiber, retryLane) {
		fiber = fiber.memoizedState;
		if (null !== fiber && null !== fiber.dehydrated) {
			var a = fiber.retryLane;
			fiber.retryLane = 0 !== a && a < retryLane ? a : retryLane;
		}
	}
	function markRetryLaneIfNotHydrated(fiber, retryLane) {
		markRetryLaneImpl(fiber, retryLane);
		(fiber = fiber.alternate) && markRetryLaneImpl(fiber, retryLane);
	}
	function attemptContinuousHydration(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var root = enqueueConcurrentRenderForLane(fiber, 67108864);
			null !== root && scheduleUpdateOnFiber(root, fiber, 67108864);
			markRetryLaneIfNotHydrated(fiber, 67108864);
		}
	}
	function attemptHydrationAtCurrentPriority(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var lane = requestUpdateLane();
			lane = getBumpedLaneForHydrationByLane(lane);
			var root = enqueueConcurrentRenderForLane(fiber, lane);
			null !== root && scheduleUpdateOnFiber(root, fiber, lane);
			markRetryLaneIfNotHydrated(fiber, lane);
		}
	}
	var _enabled = !0;
	function dispatchDiscreteEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 2, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchContinuousEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 8, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchEvent(domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (_enabled) {
			var blockedOn = findInstanceBlockingEvent(nativeEvent);
			if (null === blockedOn) dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer), clearIfContinuousEvent(domEventName, nativeEvent);
			else if (queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)) nativeEvent.stopPropagation();
			else if (clearIfContinuousEvent(domEventName, nativeEvent), eventSystemFlags & 4 && -1 < discreteReplayableEvents.indexOf(domEventName)) {
				for (; null !== blockedOn;) {
					var fiber = getInstanceFromNode(blockedOn);
					if (null !== fiber) switch (fiber.tag) {
						case 3:
							fiber = fiber.stateNode;
							if (fiber.current.memoizedState.isDehydrated) {
								var lanes = getHighestPriorityLanes(fiber.pendingLanes);
								if (0 !== lanes) {
									var root = fiber;
									root.pendingLanes |= 2;
									for (root.entangledLanes |= 2; lanes;) {
										var lane = 1 << 31 - clz32(lanes);
										root.entanglements[1] |= lane;
										lanes &= ~lane;
									}
									ensureRootIsScheduled(fiber);
									0 === (executionContext & 6) && (workInProgressRootRenderTargetTime = now() + 500, flushSyncWorkAcrossRoots_impl(0, !1));
								}
							}
							break;
						case 31:
						case 13: root = enqueueConcurrentRenderForLane(fiber, 2), null !== root && scheduleUpdateOnFiber(root, fiber, 2), flushSyncWork$1(), markRetryLaneIfNotHydrated(fiber, 2);
					}
					fiber = findInstanceBlockingEvent(nativeEvent);
					null === fiber && dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer);
					if (fiber === blockedOn) break;
					blockedOn = fiber;
				}
				null !== blockedOn && nativeEvent.stopPropagation();
			} else dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, null, targetContainer);
		}
	}
	function findInstanceBlockingEvent(nativeEvent) {
		nativeEvent = getEventTarget(nativeEvent);
		return findInstanceBlockingTarget(nativeEvent);
	}
	var return_targetInst = null;
	function findInstanceBlockingTarget(targetNode) {
		return_targetInst = null;
		targetNode = getClosestInstanceFromNode(targetNode);
		if (null !== targetNode) {
			var nearestMounted = getNearestMountedFiber(targetNode);
			if (null === nearestMounted) targetNode = null;
			else {
				var tag = nearestMounted.tag;
				if (13 === tag) {
					targetNode = getSuspenseInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (31 === tag) {
					targetNode = getActivityInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (3 === tag) {
					if (nearestMounted.stateNode.current.memoizedState.isDehydrated) return 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					targetNode = null;
				} else nearestMounted !== targetNode && (targetNode = null);
			}
		}
		return_targetInst = targetNode;
		return null;
	}
	function getEventPriority(domEventName) {
		switch (domEventName) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (getCurrentPriorityLevel()) {
				case ImmediatePriority: return 2;
				case UserBlockingPriority: return 8;
				case NormalPriority$1:
				case LowPriority: return 32;
				case IdlePriority: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var hasScheduledReplayAttempt = !1;
	var queuedFocus = null;
	var queuedDrag = null;
	var queuedMouse = null;
	var queuedPointers = /* @__PURE__ */ new Map();
	var queuedPointerCaptures = /* @__PURE__ */ new Map();
	var queuedExplicitHydrationTargets = [];
	var discreteReplayableEvents = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function clearIfContinuousEvent(domEventName, nativeEvent) {
		switch (domEventName) {
			case "focusin":
			case "focusout":
				queuedFocus = null;
				break;
			case "dragenter":
			case "dragleave":
				queuedDrag = null;
				break;
			case "mouseover":
			case "mouseout":
				queuedMouse = null;
				break;
			case "pointerover":
			case "pointerout":
				queuedPointers.delete(nativeEvent.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": queuedPointerCaptures.delete(nativeEvent.pointerId);
		}
	}
	function accumulateOrCreateContinuousQueuedReplayableEvent(existingQueuedEvent, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (null === existingQueuedEvent || existingQueuedEvent.nativeEvent !== nativeEvent) return existingQueuedEvent = {
			blockedOn,
			domEventName,
			eventSystemFlags,
			nativeEvent,
			targetContainers: [targetContainer]
		}, null !== blockedOn && (blockedOn = getInstanceFromNode(blockedOn), null !== blockedOn && attemptContinuousHydration(blockedOn)), existingQueuedEvent;
		existingQueuedEvent.eventSystemFlags |= eventSystemFlags;
		blockedOn = existingQueuedEvent.targetContainers;
		null !== targetContainer && -1 === blockedOn.indexOf(targetContainer) && blockedOn.push(targetContainer);
		return existingQueuedEvent;
	}
	function queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		switch (domEventName) {
			case "focusin": return queuedFocus = accumulateOrCreateContinuousQueuedReplayableEvent(queuedFocus, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "dragenter": return queuedDrag = accumulateOrCreateContinuousQueuedReplayableEvent(queuedDrag, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "mouseover": return queuedMouse = accumulateOrCreateContinuousQueuedReplayableEvent(queuedMouse, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "pointerover":
				var pointerId = nativeEvent.pointerId;
				queuedPointers.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointers.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent));
				return !0;
			case "gotpointercapture": return pointerId = nativeEvent.pointerId, queuedPointerCaptures.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointerCaptures.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)), !0;
		}
		return !1;
	}
	function attemptExplicitHydrationTarget(queuedTarget) {
		var targetInst = getClosestInstanceFromNode(queuedTarget.target);
		if (null !== targetInst) {
			var nearestMounted = getNearestMountedFiber(targetInst);
			if (null !== nearestMounted) {
				if (targetInst = nearestMounted.tag, 13 === targetInst) {
					if (targetInst = getSuspenseInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (31 === targetInst) {
					if (targetInst = getActivityInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (3 === targetInst && nearestMounted.stateNode.current.memoizedState.isDehydrated) {
					queuedTarget.blockedOn = 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					return;
				}
			}
		}
		queuedTarget.blockedOn = null;
	}
	function attemptReplayContinuousQueuedEvent(queuedEvent) {
		if (null !== queuedEvent.blockedOn) return !1;
		for (var targetContainers = queuedEvent.targetContainers; 0 < targetContainers.length;) {
			var nextBlockedOn = findInstanceBlockingEvent(queuedEvent.nativeEvent);
			if (null === nextBlockedOn) {
				nextBlockedOn = queuedEvent.nativeEvent;
				var nativeEventClone = new nextBlockedOn.constructor(nextBlockedOn.type, nextBlockedOn);
				currentReplayingEvent = nativeEventClone;
				nextBlockedOn.target.dispatchEvent(nativeEventClone);
				currentReplayingEvent = null;
			} else return targetContainers = getInstanceFromNode(nextBlockedOn), null !== targetContainers && attemptContinuousHydration(targetContainers), queuedEvent.blockedOn = nextBlockedOn, !1;
			targetContainers.shift();
		}
		return !0;
	}
	function attemptReplayContinuousQueuedEventInMap(queuedEvent, key, map) {
		attemptReplayContinuousQueuedEvent(queuedEvent) && map.delete(key);
	}
	function replayUnblockedEvents() {
		hasScheduledReplayAttempt = !1;
		null !== queuedFocus && attemptReplayContinuousQueuedEvent(queuedFocus) && (queuedFocus = null);
		null !== queuedDrag && attemptReplayContinuousQueuedEvent(queuedDrag) && (queuedDrag = null);
		null !== queuedMouse && attemptReplayContinuousQueuedEvent(queuedMouse) && (queuedMouse = null);
		queuedPointers.forEach(attemptReplayContinuousQueuedEventInMap);
		queuedPointerCaptures.forEach(attemptReplayContinuousQueuedEventInMap);
	}
	function scheduleCallbackIfUnblocked(queuedEvent, unblocked) {
		queuedEvent.blockedOn === unblocked && (queuedEvent.blockedOn = null, hasScheduledReplayAttempt || (hasScheduledReplayAttempt = !0, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, replayUnblockedEvents)));
	}
	var lastScheduledReplayQueue = null;
	function scheduleReplayQueueIfNeeded(formReplayingQueue) {
		lastScheduledReplayQueue !== formReplayingQueue && (lastScheduledReplayQueue = formReplayingQueue, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, function() {
			lastScheduledReplayQueue === formReplayingQueue && (lastScheduledReplayQueue = null);
			for (var i = 0; i < formReplayingQueue.length; i += 3) {
				var form = formReplayingQueue[i], submitterOrAction = formReplayingQueue[i + 1], formData = formReplayingQueue[i + 2];
				if ("function" !== typeof submitterOrAction) if (null === findInstanceBlockingTarget(submitterOrAction || form)) continue;
				else break;
				var formInst = getInstanceFromNode(form);
				null !== formInst && (formReplayingQueue.splice(i, 3), i -= 3, startHostTransition(formInst, {
					pending: !0,
					data: formData,
					method: form.method,
					action: submitterOrAction
				}, submitterOrAction, formData));
			}
		}));
	}
	function retryIfBlockedOn(unblocked) {
		function unblock(queuedEvent) {
			return scheduleCallbackIfUnblocked(queuedEvent, unblocked);
		}
		null !== queuedFocus && scheduleCallbackIfUnblocked(queuedFocus, unblocked);
		null !== queuedDrag && scheduleCallbackIfUnblocked(queuedDrag, unblocked);
		null !== queuedMouse && scheduleCallbackIfUnblocked(queuedMouse, unblocked);
		queuedPointers.forEach(unblock);
		queuedPointerCaptures.forEach(unblock);
		for (var i = 0; i < queuedExplicitHydrationTargets.length; i++) {
			var queuedTarget = queuedExplicitHydrationTargets[i];
			queuedTarget.blockedOn === unblocked && (queuedTarget.blockedOn = null);
		}
		for (; 0 < queuedExplicitHydrationTargets.length && (i = queuedExplicitHydrationTargets[0], null === i.blockedOn);) attemptExplicitHydrationTarget(i), null === i.blockedOn && queuedExplicitHydrationTargets.shift();
		i = (unblocked.ownerDocument || unblocked).$$reactFormReplay;
		if (null != i) for (queuedTarget = 0; queuedTarget < i.length; queuedTarget += 3) {
			var form = i[queuedTarget], submitterOrAction = i[queuedTarget + 1], formProps = form[internalPropsKey] || null;
			if ("function" === typeof submitterOrAction) formProps || scheduleReplayQueueIfNeeded(i);
			else if (formProps) {
				var action = null;
				if (submitterOrAction && submitterOrAction.hasAttribute("formAction")) {
					if (form = submitterOrAction, formProps = submitterOrAction[internalPropsKey] || null) action = formProps.formAction;
					else if (null !== findInstanceBlockingTarget(form)) continue;
				} else action = formProps.action;
				"function" === typeof action ? i[queuedTarget + 1] = action : (i.splice(queuedTarget, 3), queuedTarget -= 3);
				scheduleReplayQueueIfNeeded(i);
			}
		}
	}
	function defaultOnDefaultTransitionIndicator() {
		function handleNavigate(event) {
			event.canIntercept && "react-transition" === event.info && event.intercept({
				handler: function() {
					return new Promise(function(resolve) {
						return pendingResolve = resolve;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function handleNavigateComplete() {
			null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			isCancelled || setTimeout(startFakeNavigation, 20);
		}
		function startFakeNavigation() {
			if (!isCancelled && !navigation.transition) {
				var currentEntry = navigation.currentEntry;
				currentEntry && null != currentEntry.url && navigation.navigate(currentEntry.url, {
					state: currentEntry.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if ("object" === typeof navigation) {
			var isCancelled = !1, pendingResolve = null;
			navigation.addEventListener("navigate", handleNavigate);
			navigation.addEventListener("navigatesuccess", handleNavigateComplete);
			navigation.addEventListener("navigateerror", handleNavigateComplete);
			setTimeout(startFakeNavigation, 100);
			return function() {
				isCancelled = !0;
				navigation.removeEventListener("navigate", handleNavigate);
				navigation.removeEventListener("navigatesuccess", handleNavigateComplete);
				navigation.removeEventListener("navigateerror", handleNavigateComplete);
				null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			};
		}
	}
	function ReactDOMRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.render = ReactDOMRoot.prototype.render = function(children) {
		var root = this._internalRoot;
		if (null === root) throw Error(formatProdErrorMessage(409));
		var current = root.current;
		updateContainerImpl(current, requestUpdateLane(), children, root, null, null);
	};
	ReactDOMHydrationRoot.prototype.unmount = ReactDOMRoot.prototype.unmount = function() {
		var root = this._internalRoot;
		if (null !== root) {
			this._internalRoot = null;
			var container = root.containerInfo;
			updateContainerImpl(root.current, 2, null, root, null, null);
			flushSyncWork$1();
			container[internalContainerInstanceKey] = null;
		}
	};
	function ReactDOMHydrationRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.unstable_scheduleHydration = function(target) {
		if (target) {
			var updatePriority = resolveUpdatePriority();
			target = {
				blockedOn: null,
				target,
				priority: updatePriority
			};
			for (var i = 0; i < queuedExplicitHydrationTargets.length && 0 !== updatePriority && updatePriority < queuedExplicitHydrationTargets[i].priority; i++);
			queuedExplicitHydrationTargets.splice(i, 0, target);
			0 === i && attemptExplicitHydrationTarget(target);
		}
	};
	var isomorphicReactPackageVersion$jscomp$inline_2043 = React.version;
	if ("19.3.1" !== isomorphicReactPackageVersion$jscomp$inline_2043) throw Error(formatProdErrorMessage(527, isomorphicReactPackageVersion$jscomp$inline_2043, "19.3.1"));
	ReactDOMSharedInternals.findDOMNode = function(componentOrElement) {
		var fiber = componentOrElement._reactInternals;
		if (void 0 === fiber) {
			if ("function" === typeof componentOrElement.render) throw Error(formatProdErrorMessage(188));
			componentOrElement = Object.keys(componentOrElement).join(",");
			throw Error(formatProdErrorMessage(268, componentOrElement));
		}
		componentOrElement = findCurrentFiberUsingSlowPath(fiber);
		componentOrElement = null !== componentOrElement ? findCurrentHostFiberImpl(componentOrElement) : null;
		componentOrElement = null === componentOrElement ? null : componentOrElement.stateNode;
		return componentOrElement;
	};
	var internals$jscomp$inline_2586 = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: ReactSharedInternals,
		reconcilerVersion: "19.3.1"
	};
	if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
		var hook$jscomp$inline_2587 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!hook$jscomp$inline_2587.isDisabled && hook$jscomp$inline_2587.supportsFiber) try {
			rendererID = hook$jscomp$inline_2587.inject(internals$jscomp$inline_2586), injectedHook = hook$jscomp$inline_2587;
		} catch (err) {}
	}
	exports.createRoot = function(container, options) {
		if (!isValidContainer(container)) throw Error(formatProdErrorMessage(299));
		var isStrictMode = !1, identifierPrefix = "", onUncaughtError = defaultOnUncaughtError, onCaughtError = defaultOnCaughtError, onRecoverableError = defaultOnRecoverableError;
		null !== options && void 0 !== options && (!0 === options.unstable_strictMode && (isStrictMode = !0), void 0 !== options.identifierPrefix && (identifierPrefix = options.identifierPrefix), void 0 !== options.onUncaughtError && (onUncaughtError = options.onUncaughtError), void 0 !== options.onCaughtError && (onCaughtError = options.onCaughtError), void 0 !== options.onRecoverableError && (onRecoverableError = options.onRecoverableError));
		options = createFiberRoot(container, 1, !1, null, null, isStrictMode, identifierPrefix, null, onUncaughtError, onCaughtError, onRecoverableError, defaultOnDefaultTransitionIndicator);
		container[internalContainerInstanceKey] = options.current;
		listenToAllSupportedEvents(container);
		return new ReactDOMRoot(options);
	};
}));
// node_modules/react-dom/client.js
var require_client = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_client_production();
}));
// node_modules/lucide-react/dist/esm/shared/src/utils.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var toCamelCase = (string) => string.replace(/^([A-Z])|[\s-_]+(\w)/g, (match, p1, p2) => p2 ? p2.toUpperCase() : p1.toLowerCase());
var toPascalCase = (string) => {
	const camelCase = toCamelCase(string);
	return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
	return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
var hasA11yProp = (props) => {
	for (const prop in props) if (prop.startsWith("aria-") || prop === "role" || prop === "title") return true;
};
// node_modules/lucide-react/dist/esm/defaultAttributes.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var defaultAttributes = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round"
};
// node_modules/lucide-react/dist/esm/Icon.js
var import_react = /* @__PURE__ */ __toESM(require_react());
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Icon = (0, import_react.forwardRef)(({ color = "currentColor", size = 24, strokeWidth = 2, absoluteStrokeWidth, className = "", children, iconNode, ...rest }, ref) => (0, import_react.createElement)("svg", {
	ref,
	...defaultAttributes,
	width: size,
	height: size,
	stroke: color,
	strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
	className: mergeClasses("lucide", className),
	...!children && !hasA11yProp(rest) && { "aria-hidden": "true" },
	...rest
}, [...iconNode.map(([tag, attrs]) => (0, import_react.createElement)(tag, attrs)), ...Array.isArray(children) ? children : [children]]));
// node_modules/lucide-react/dist/esm/createLucideIcon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var createLucideIcon = (iconName, iconNode) => {
	const Component = (0, import_react.forwardRef)(({ className, ...props }, ref) => (0, import_react.createElement)(Icon, {
		ref,
		iconNode,
		className: mergeClasses(`lucide-${toKebabCase(toPascalCase(iconName))}`, `lucide-${iconName}`, className),
		...props
	}));
	Component.displayName = toPascalCase(iconName);
	return Component;
};
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Activity = createLucideIcon("activity", [["path", {
	d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
	key: "169zse"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowUpDown = createLucideIcon("arrow-up-down", [
	["path", {
		d: "m21 16-4 4-4-4",
		key: "f6ql7i"
	}],
	["path", {
		d: "M17 20V4",
		key: "1ejh1v"
	}],
	["path", {
		d: "m3 8 4-4 4 4",
		key: "11wl7u"
	}],
	["path", {
		d: "M7 4v16",
		key: "1glfcx"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Ban = createLucideIcon("ban", [["path", {
	d: "M4.929 4.929 19.07 19.071",
	key: "196cmz"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Check = createLucideIcon("check", [["path", {
	d: "M20 6 9 17l-5-5",
	key: "1gmf2c"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronDown = createLucideIcon("chevron-down", [["path", {
	d: "m6 9 6 6 6-6",
	key: "qrunsl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronUp = createLucideIcon("chevron-up", [["path", {
	d: "m18 15-6-6-6 6",
	key: "153udz"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleCheck = createLucideIcon("circle-check", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleX = createLucideIcon("circle-x", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "m15 9-6 6",
		key: "1uzhvr"
	}],
	["path", {
		d: "m9 9 6 6",
		key: "z0biqf"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Copy = createLucideIcon("copy", [["rect", {
	width: "14",
	height: "14",
	x: "8",
	y: "8",
	rx: "2",
	ry: "2",
	key: "17jyea"
}], ["path", {
	d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
	key: "zix9uf"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Crosshair = createLucideIcon("crosshair", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["line", {
		x1: "22",
		x2: "18",
		y1: "12",
		y2: "12",
		key: "l9bcsi"
	}],
	["line", {
		x1: "6",
		x2: "2",
		y1: "12",
		y2: "12",
		key: "13hhkx"
	}],
	["line", {
		x1: "12",
		x2: "12",
		y1: "6",
		y2: "2",
		key: "10w3f3"
	}],
	["line", {
		x1: "12",
		x2: "12",
		y1: "22",
		y2: "18",
		key: "15g9kq"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Database = createLucideIcon("database", [
	["ellipse", {
		cx: "12",
		cy: "5",
		rx: "9",
		ry: "3",
		key: "msslwz"
	}],
	["path", {
		d: "M3 5V19A9 3 0 0 0 21 19V5",
		key: "1wlel7"
	}],
	["path", {
		d: "M3 12A9 3 0 0 0 21 12",
		key: "mv7ke4"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Download = createLucideIcon("download", [
	["path", {
		d: "M12 15V3",
		key: "m9g1x1"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}],
	["path", {
		d: "m7 10 5 5 5-5",
		key: "brsn70"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Flame = createLucideIcon("flame", [["path", {
	d: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4",
	key: "1slcih"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FlaskConical = createLucideIcon("flask-conical", [
	["path", {
		d: "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2",
		key: "18mbvz"
	}],
	["path", {
		d: "M6.453 15h11.094",
		key: "3shlmq"
	}],
	["path", {
		d: "M8.5 2h7",
		key: "csnxdl"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderGit2 = createLucideIcon("folder-git-2", [
	["path", {
		d: "M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v5",
		key: "1w6njk"
	}],
	["circle", {
		cx: "13",
		cy: "12",
		r: "2",
		key: "1j92g6"
	}],
	["path", {
		d: "M18 19c-2.8 0-5-2.2-5-5v8",
		key: "pkpw2h"
	}],
	["circle", {
		cx: "20",
		cy: "19",
		r: "2",
		key: "1obnsp"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Globe = createLucideIcon("globe", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",
		key: "13o1zl"
	}],
	["path", {
		d: "M2 12h20",
		key: "9i4pu4"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Layers = createLucideIcon("layers", [
	["path", {
		d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
		key: "zw3jo"
	}],
	["path", {
		d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
		key: "1wduqc"
	}],
	["path", {
		d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
		key: "kqbvx6"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Plus = createLucideIcon("plus", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}], ["path", {
	d: "M12 5v14",
	key: "s699le"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RotateCcw = createLucideIcon("rotate-ccw", [["path", {
	d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
	key: "1357e3"
}], ["path", {
	d: "M3 3v5h5",
	key: "1xhq8a"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Search = createLucideIcon("search", [["path", {
	d: "m21 21-4.34-4.34",
	key: "14j7rj"
}], ["circle", {
	cx: "11",
	cy: "11",
	r: "8",
	key: "4ej97u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShieldCheck = createLucideIcon("shield-check", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Smartphone = createLucideIcon("smartphone", [["rect", {
	width: "14",
	height: "20",
	x: "5",
	y: "2",
	rx: "2",
	ry: "2",
	key: "1yt0o3"
}], ["path", {
	d: "M12 18h.01",
	key: "mhygvu"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Sparkles = createLucideIcon("sparkles", [
	["path", {
		d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
		key: "1s2grr"
	}],
	["path", {
		d: "M20 2v4",
		key: "1rf3ol"
	}],
	["path", {
		d: "M22 4h-4",
		key: "gwowj6"
	}],
	["circle", {
		cx: "4",
		cy: "20",
		r: "2",
		key: "6kqj1y"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trash2 = createLucideIcon("trash-2", [
	["path", {
		d: "M10 11v6",
		key: "nco0om"
	}],
	["path", {
		d: "M14 11v6",
		key: "outv1u"
	}],
	["path", {
		d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
		key: "miytrc"
	}],
	["path", {
		d: "M3 6h18",
		key: "d0wm0j"
	}],
	["path", {
		d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
		key: "e791ji"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var TrendingUp = createLucideIcon("trending-up", [["path", {
	d: "M16 7h6v6",
	key: "box55l"
}], ["path", {
	d: "m22 7-8.5 8.5-5-5L2 17",
	key: "1t1m79"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var TriangleAlert = createLucideIcon("triangle-alert", [
	["path", {
		d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
		key: "wmoenq"
	}],
	["path", {
		d: "M12 9v4",
		key: "juzpu7"
	}],
	["path", {
		d: "M12 17h.01",
		key: "p32p05"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Undo2 = createLucideIcon("undo-2", [["path", {
	d: "M9 14 4 9l5-5",
	key: "102s5s"
}], ["path", {
	d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11",
	key: "f3b9sd"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Upload = createLucideIcon("upload", [
	["path", {
		d: "M12 3v12",
		key: "1x0j5s"
	}],
	["path", {
		d: "m17 8-5-5-5 5",
		key: "7q97r8"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Wallet = createLucideIcon("wallet", [["path", {
	d: "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1",
	key: "18etb6"
}], ["path", {
	d: "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4",
	key: "xoc0q4"
}]]);
// src/modules/bacbo/bacboHistory.ts
var import_client = require_client();
function buildBeadPlate(rounds) {
	return rounds.map((r, idx) => ({
		roundNumber: r.roundNumber,
		outcome: r.outcome,
		winningTotal: r.winningTotal,
		row: idx % 6,
		col: Math.floor(idx / 6),
		recordId: r.id
	}));
}
function formatOutcomeShort(outcome) {
	if (outcome === "P") return "Azul";
	if (outcome === "B") return "Vermelho";
	if (outcome === "T") return "Amarelo";
	return "Aguardar";
}
function formatBetOptionLabel(bet) {
	if (bet === "P") return "AZUL (JOGADOR)";
	if (bet === "B") return "VERMELHO (BANCA)";
	if (bet === "T") return "AMARELO (EMPATE)";
	if (bet === "PT") return "DUPLA: AZUL + AMARELO";
	if (bet === "BT") return "DUPLA: VERMELHO + AMARELO";
	return "AGUARDAR";
}
function formatBetOptionShort(bet) {
	if (bet === "P") return "Azul";
	if (bet === "B") return "Vermelho";
	if (bet === "T") return "Amarelo";
	if (bet === "PT") return "Azul + Amarelo";
	if (bet === "BT") return "Vermelho + Amarelo";
	return "Aguardar";
}
function didBetOptionHit(bet, actual) {
	if (bet === "NONE") return false;
	if (bet === "PT") return actual === "P" || actual === "T";
	if (bet === "BT") return actual === "B" || actual === "T";
	return bet === actual;
}
/**
* Ciclo real observado na Kwanzabet Bac Bo:
* - 0s..9s após o resultado sair: janela para apostas (dados ainda parados).
* - 9s..21s: dados a girar (~10–12s) até parar no próximo resultado.
*/
function getBacBoRoundCycleStatus(lastLiveResultAtMs, nowMs = Date.now()) {
	if (!lastLiveResultAtMs) return {
		phase: "WAITING_RESULT",
		label: "A aguardar resultado",
		countdownSec: 0,
		detail: "Ciclo sincroniza assim que registar ou ler o próximo resultado"
	};
	const elapsedSec = Math.max(0, Math.floor((nowMs - lastLiveResultAtMs) / 1e3));
	if (elapsedSec < 9) {
		const rem = 9 - elapsedSec;
		return {
			phase: "BETTING_WINDOW",
			label: `Apostas: ${rem}s`,
			countdownSec: rem,
			detail: `Resultado saiu · dados giram em ${rem}s`
		};
	}
	if (elapsedSec < 21) {
		const rem = 21 - elapsedSec;
		return {
			phase: "ROLLING",
			label: `Dados a girar: ~${rem}s`,
			countdownSec: rem,
			detail: `Dados a girar (~10–12s) · resultado em ~${rem}s`
		};
	}
	return {
		phase: "WAITING_RESULT",
		label: "A aguardar leitura...",
		countdownSec: 0,
		detail: "Pronto para registar o resultado desta jogada"
	};
}
// src/modules/bacbo/bacboDatabase.ts
var LS_KEY_ROUNDS = "roletavision_bacbo_rounds_v1";
var LS_KEY_META = "roletavision_bacbo_meta_v1";
var LS_KEY_PERSISTENT_MEMORY = "roletavision_bacbo_persistent_memory_v1";
var LS_KEY_BANKROLL_CFG = "roletavision_bacbo_bankroll_cfg_v1";
var IDB_NAME = "RoletaVisionBacBoDB";
var IDB_VERSION = 1;
var IDB_STORE = "rounds";
var DEFAULT_BANKROLL_CONFIG = {
	bancaInicial: 1e3,
	bancaAtual: 1e3,
	stakePct: 3,
	tieProtectionPct: 10,
	corteMinimoPct: 58,
	stopGreenPct: 5,
	stopLossPct: 15,
	maxGale: 1,
	operandoGordura: false,
	autoGordura: true
};
function isValidRecord(item) {
	if (!item || typeof item !== "object") return false;
	const r = item;
	const validOutcome = r.outcome === "P" || r.outcome === "B" || r.outcome === "T";
	return typeof r.id === "string" && typeof r.roundNumber === "number" && typeof r.timestamp === "string" && validOutcome;
}
function openIndexedDb() {
	return new Promise((resolve) => {
		if (typeof window === "undefined" || !("indexedDB" in window)) {
			resolve(null);
			return;
		}
		try {
			const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: "id" });
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
}
async function syncRoundsToIndexedDb(rounds) {
	const db = await openIndexedDb();
	if (!db) return;
	try {
		await new Promise((resolve) => {
			const tx = db.transaction(IDB_STORE, "readwrite");
			const store = tx.objectStore(IDB_STORE);
			store.clear();
			for (const r of rounds) store.put(r);
			tx.oncomplete = () => resolve();
			tx.onerror = () => resolve();
		});
	} finally {
		db.close();
	}
}
async function loadRoundsFromIndexedDb() {
	const db = await openIndexedDb();
	if (!db) return null;
	try {
		return await new Promise((resolve) => {
			const req = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).getAll();
			req.onsuccess = () => {
				const res = Array.isArray(req.result) ? req.result.filter(isValidRecord) : [];
				res.sort((a, b) => a.roundNumber - b.roundNumber);
				resolve(res);
			};
			req.onerror = () => resolve(null);
		});
	} finally {
		db.close();
	}
}
function loadRoundsSync() {
	try {
		const raw = localStorage.getItem(LS_KEY_ROUNDS);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isValidRecord).sort((a, b) => a.roundNumber - b.roundNumber);
	} catch {
		return [];
	}
}
function saveRounds(rounds) {
	const ordered = [...rounds].sort((a, b) => a.roundNumber - b.roundNumber);
	try {
		localStorage.setItem(LS_KEY_ROUNDS, JSON.stringify(ordered));
		localStorage.setItem(LS_KEY_META, JSON.stringify({
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			count: ordered.length
		}));
	} catch {
		try {
			localStorage.setItem(LS_KEY_ROUNDS, JSON.stringify(ordered.slice(-2500)));
		} catch {}
	}
	syncRoundsToIndexedDb(ordered);
}
function clearAllRounds() {
	try {
		localStorage.removeItem(LS_KEY_ROUNDS);
		localStorage.removeItem(LS_KEY_META);
	} catch {}
	syncRoundsToIndexedDb([]);
}
function createEmptyPersistentMemory() {
	return {
		version: 1,
		totalLearnedRounds: 0,
		sessionsCount: 1,
		outcomeCounts: {
			P: 0,
			B: 0,
			T: 0
		},
		numberColorCounts: {},
		numberColorTransitions: {},
		strategyHistory: {},
		lastUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
}
function loadPersistentMemorySync() {
	try {
		const raw = localStorage.getItem(LS_KEY_PERSISTENT_MEMORY);
		if (!raw) return createEmptyPersistentMemory();
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") return createEmptyPersistentMemory();
		return {
			version: 1,
			totalLearnedRounds: typeof parsed.totalLearnedRounds === "number" ? parsed.totalLearnedRounds : 0,
			sessionsCount: typeof parsed.sessionsCount === "number" ? parsed.sessionsCount : 1,
			outcomeCounts: {
				P: parsed.outcomeCounts?.P ?? 0,
				B: parsed.outcomeCounts?.B ?? 0,
				T: parsed.outcomeCounts?.T ?? 0
			},
			numberColorCounts: parsed.numberColorCounts ?? {},
			numberColorTransitions: parsed.numberColorTransitions ?? {},
			strategyHistory: parsed.strategyHistory ?? {},
			lastUpdatedAt: typeof parsed.lastUpdatedAt === "string" ? parsed.lastUpdatedAt : (/* @__PURE__ */ new Date()).toISOString()
		};
	} catch {
		return createEmptyPersistentMemory();
	}
}
function savePersistentMemory(memory) {
	try {
		localStorage.setItem(LS_KEY_PERSISTENT_MEMORY, JSON.stringify(memory));
	} catch {}
}
function clearPersistentMemory() {
	const empty = createEmptyPersistentMemory();
	savePersistentMemory(empty);
	return empty;
}
function makeNumberColorKey(winningTotal, outcome) {
	return `${typeof winningTotal === "number" && winningTotal >= 2 && winningTotal <= 12 ? String(winningTotal) : "ANY"}_${outcome}`;
}
/**
* Atualiza a memória contínua global com uma nova rodada registada (mantida mesmo após Zerar Sessão).
*/
function updatePersistentMemoryWithRound(memory, newRound, prevRound, activeSignalsBefore) {
	const next = {
		...memory,
		totalLearnedRounds: memory.totalLearnedRounds + 1,
		outcomeCounts: {
			...memory.outcomeCounts,
			[newRound.outcome]: (memory.outcomeCounts[newRound.outcome] ?? 0) + 1
		},
		numberColorCounts: { ...memory.numberColorCounts },
		numberColorTransitions: { ...memory.numberColorTransitions },
		strategyHistory: { ...memory.strategyHistory },
		lastUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	const ncKey = makeNumberColorKey(newRound.winningTotal, newRound.outcome);
	next.numberColorCounts[ncKey] = (next.numberColorCounts[ncKey] ?? 0) + 1;
	if (prevRound) {
		const prevKey = makeNumberColorKey(prevRound.winningTotal, prevRound.outcome);
		const existingTrans = next.numberColorTransitions[prevKey] ?? {
			P: 0,
			B: 0,
			T: 0
		};
		next.numberColorTransitions[prevKey] = {
			...existingTrans,
			[newRound.outcome]: (existingTrans[newRound.outcome] ?? 0) + 1
		};
	}
	if (activeSignalsBefore && activeSignalsBefore.length > 0) for (const sig of activeSignalsBefore) {
		if (!sig.active || sig.suggestion === "NONE") continue;
		const cur = next.strategyHistory[sig.strategyId] ?? {
			hits: 0,
			misses: 0
		};
		const isHit = sig.suggestion === newRound.outcome;
		next.strategyHistory[sig.strategyId] = {
			hits: cur.hits + (isHit ? 1 : 0),
			misses: cur.misses + (isHit ? 0 : 1)
		};
	}
	savePersistentMemory(next);
	return next;
}
function learnBatchIntoPersistentMemory(memory, importedRounds) {
	let acc = memory;
	for (let i = 0; i < importedRounds.length; i++) {
		const r = importedRounds[i];
		const prev = i > 0 ? importedRounds[i - 1] : null;
		acc = {
			...acc,
			totalLearnedRounds: acc.totalLearnedRounds + 1,
			outcomeCounts: {
				...acc.outcomeCounts,
				[r.outcome]: (acc.outcomeCounts[r.outcome] ?? 0) + 1
			},
			numberColorCounts: {
				...acc.numberColorCounts,
				[makeNumberColorKey(r.winningTotal, r.outcome)]: (acc.numberColorCounts[makeNumberColorKey(r.winningTotal, r.outcome)] ?? 0) + 1
			},
			numberColorTransitions: prev ? {
				...acc.numberColorTransitions,
				[makeNumberColorKey(prev.winningTotal, prev.outcome)]: {
					...acc.numberColorTransitions[makeNumberColorKey(prev.winningTotal, prev.outcome)] ?? {
						P: 0,
						B: 0,
						T: 0
					},
					[r.outcome]: ((acc.numberColorTransitions[makeNumberColorKey(prev.winningTotal, prev.outcome)] ?? {
						P: 0,
						B: 0,
						T: 0
					})[r.outcome] ?? 0) + 1
				}
			} : acc.numberColorTransitions,
			lastUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
	}
	savePersistentMemory(acc);
	return acc;
}
function incrementPersistentSessionCount(memory) {
	const next = {
		...memory,
		sessionsCount: memory.sessionsCount + 1,
		lastUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	savePersistentMemory(next);
	return next;
}
function loadBankrollConfigSync() {
	try {
		const raw = localStorage.getItem(LS_KEY_BANKROLL_CFG);
		if (!raw) return DEFAULT_BANKROLL_CONFIG;
		const parsed = JSON.parse(raw);
		return {
			bancaInicial: typeof parsed.bancaInicial === "number" && parsed.bancaInicial > 0 ? parsed.bancaInicial : DEFAULT_BANKROLL_CONFIG.bancaInicial,
			bancaAtual: typeof parsed.bancaAtual === "number" && parsed.bancaAtual >= 0 ? parsed.bancaAtual : DEFAULT_BANKROLL_CONFIG.bancaAtual,
			stakePct: typeof parsed.stakePct === "number" && parsed.stakePct >= .5 && parsed.stakePct <= 10 ? parsed.stakePct : DEFAULT_BANKROLL_CONFIG.stakePct,
			tieProtectionPct: typeof parsed.tieProtectionPct === "number" && parsed.tieProtectionPct >= 0 && parsed.tieProtectionPct <= 30 ? parsed.tieProtectionPct : DEFAULT_BANKROLL_CONFIG.tieProtectionPct,
			corteMinimoPct: typeof parsed.corteMinimoPct === "number" && parsed.corteMinimoPct >= 45 && parsed.corteMinimoPct <= 85 ? parsed.corteMinimoPct : DEFAULT_BANKROLL_CONFIG.corteMinimoPct,
			stopGreenPct: typeof parsed.stopGreenPct === "number" && parsed.stopGreenPct >= 1 && parsed.stopGreenPct <= 30 ? parsed.stopGreenPct : DEFAULT_BANKROLL_CONFIG.stopGreenPct,
			stopLossPct: typeof parsed.stopLossPct === "number" && parsed.stopLossPct >= 5 && parsed.stopLossPct <= 50 ? parsed.stopLossPct : DEFAULT_BANKROLL_CONFIG.stopLossPct,
			maxGale: parsed.maxGale === 0 || parsed.maxGale === 1 || parsed.maxGale === 2 ? parsed.maxGale : 1,
			operandoGordura: Boolean(parsed.operandoGordura),
			autoGordura: parsed.autoGordura !== false
		};
	} catch {
		return DEFAULT_BANKROLL_CONFIG;
	}
}
function saveBankrollConfig(cfg) {
	try {
		localStorage.setItem(LS_KEY_BANKROLL_CFG, JSON.stringify(cfg));
	} catch {}
}
/**
* Tabela oficial de multiplicadores do Empate no Bac Bo:
* 6/7/8 -> 4x | 5/9 -> 6x | 4/10 -> 10x | 3/11 -> 25x | 2/12 -> 88x
*/
function getTieMultiplier(sum) {
	if (sum === 2 || sum === 12) return 88;
	if (sum === 3 || sum === 11) return 25;
	if (sum === 4 || sum === 10) return 10;
	if (sum === 5 || sum === 9) return 6;
	return 4;
}
function computeBankrollPlan(cfg, _betOption = "NONE") {
	const fator = cfg.operandoGordura ? .5 : 1;
	const stakeCor = Number((cfg.bancaAtual * (cfg.stakePct / 100) * fator).toFixed(2));
	const stakeEmpate = Number((stakeCor * (cfg.tieProtectionPct / 100)).toFixed(2));
	const totalRisco = Number((stakeCor + stakeEmpate).toFixed(2));
	const devolucaoCorEmpate = Number((stakeCor * .9).toFixed(2));
	const retornoEmpate4x = Number((devolucaoCorEmpate + stakeEmpate * 4).toFixed(2));
	const retornoEmpate88x = Number((devolucaoCorEmpate + stakeEmpate * 88).toFixed(2));
	const metaStopGreenValor = Number((cfg.bancaInicial * (1 + cfg.stopGreenPct / 100)).toFixed(2));
	const limiteStopLossValor = Number((cfg.bancaInicial * (1 - cfg.stopLossPct / 100)).toFixed(2));
	const lucroSessao = Number((cfg.bancaAtual - cfg.bancaInicial).toFixed(2));
	const lucroSessaoPct = cfg.bancaInicial > 0 ? Number((lucroSessao / cfg.bancaInicial * 100).toFixed(2)) : 0;
	let status = "OPERANDO";
	if (cfg.bancaAtual <= limiteStopLossValor) status = "STOP_LOSS";
	else if (cfg.operandoGordura) status = "MODO_GORDURA";
	else if (cfg.bancaAtual >= metaStopGreenValor) status = "STOP_GREEN_META";
	return {
		stakeCor,
		stakeEmpate,
		totalRisco,
		devolucaoCorEmpate,
		retornoEmpate4x,
		retornoEmpate88x,
		metaStopGreenValor,
		limiteStopLossValor,
		lucroSessao,
		lucroSessaoPct,
		status
	};
}
/**
* Calcula variação líquida real da banca considerando devolução de 90% na cor e multiplicador do Empate.
*/
function computeRoundBankrollDelta(cfg, betOption, actualOutcome, winningTotal) {
	if (betOption === "NONE") return 0;
	const plan = computeBankrollPlan(cfg, betOption);
	const stakeCor = plan.stakeCor;
	const stakeEmp = betOption === "PT" || betOption === "BT" || cfg.tieProtectionPct > 0 ? plan.stakeEmpate : 0;
	if (betOption === "T") {
		const tieOnlyStake = stakeCor;
		if (actualOutcome === "T") return Number((tieOnlyStake * getTieMultiplier(winningTotal)).toFixed(2));
		return Number((-tieOnlyStake).toFixed(2));
	}
	if (actualOutcome === (betOption === "P" || betOption === "PT" ? "P" : "B")) return Number((stakeCor - stakeEmp).toFixed(2));
	if (actualOutcome === "T") {
		const mult = getTieMultiplier(winningTotal);
		const retornoLiquido = -stakeCor * .1 + stakeEmp * mult;
		return Number(retornoLiquido.toFixed(2));
	}
	return Number((-(stakeCor + stakeEmp)).toFixed(2));
}
function createBackupPayload(rounds, persistentMemory) {
	return {
		version: 1,
		exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
		rounds: [...rounds].sort((a, b) => a.roundNumber - b.roundNumber),
		persistentMemory
	};
}
function parseBackupPayload(jsonText) {
	const parsed = JSON.parse(jsonText);
	const list = Array.isArray(parsed) ? parsed : parsed && typeof parsed === "object" && Array.isArray(parsed.rounds) ? parsed.rounds : null;
	if (!list) throw new Error("Formato de cópia de segurança inválido.");
	return list.filter(isValidRecord).sort((a, b) => a.roundNumber - b.roundNumber).map((item, idx) => ({
		...item,
		roundNumber: idx + 1
	}));
}
function exportRoundsToCsv(rounds) {
	return [[
		"Rodada",
		"DataHora",
		"Resultado",
		"TotalPlayer",
		"TotalBanker",
		"TotalVencedor",
		"DadosPlayer",
		"DadosBanker",
		"SugestaoAnterior",
		"Acerto",
		"Origem"
	].join(","), ...rounds.map((r) => {
		const sug = r.predictionBefore?.suggestion ?? "NONE";
		const hit = sug === "NONE" ? "N/A" : sug === r.outcome ? "ACERTO" : "ERRO";
		const pDice = r.playerDice ? `${r.playerDice[0]}+${r.playerDice[1]}` : "";
		const bDice = r.bankerDice ? `${r.bankerDice[0]}+${r.bankerDice[1]}` : "";
		return [
			r.roundNumber,
			r.timestamp,
			r.outcome,
			r.playerTotal ?? "",
			r.bankerTotal ?? "",
			r.winningTotal ?? "",
			pDice,
			bDice,
			sug,
			hit,
			r.source
		].join(",");
	})].join("\n");
}
function filterRounds(rounds, options) {
	const q = (options.patternQuery ?? "").trim().toUpperCase();
	const fromMs = options.dateFrom ? Date.parse(options.dateFrom) : NaN;
	const toMs = options.dateTo ? Date.parse(`${options.dateTo}T23:59:59.999Z`) : NaN;
	let filtered = rounds.filter((r) => {
		if (options.outcomeFilter && options.outcomeFilter !== "ALL" && r.outcome !== options.outcomeFilter) return false;
		const ts = Date.parse(r.timestamp);
		if (!Number.isNaN(fromMs) && !Number.isNaN(ts) && ts < fromMs) return false;
		if (!Number.isNaN(toMs) && !Number.isNaN(ts) && ts > toMs) return false;
		return true;
	});
	if (q.length > 0) {
		const normalizedSeq = q.replace(/[^PBT]/g, "");
		if (normalizedSeq.length >= 2 && /^[PBT-]+$/.test(q.replace(/\s+/g, ""))) {
			const seqStr = rounds.map((r) => r.outcome).join("");
			const matchedIds = /* @__PURE__ */ new Set();
			let idx = seqStr.indexOf(normalizedSeq);
			while (idx !== -1) {
				for (let k = idx; k < idx + normalizedSeq.length; k++) if (rounds[k]) matchedIds.add(rounds[k].id);
				idx = seqStr.indexOf(normalizedSeq, idx + 1);
			}
			filtered = filtered.filter((r) => matchedIds.has(r.id));
		} else filtered = filtered.filter((r) => {
			const patterns = r.predictionBefore?.detectedPatterns.join(" ").toUpperCase() ?? "";
			const totalStr = r.winningTotal !== null ? `TOTAL ${r.winningTotal}` : "";
			return patterns.includes(q) || totalStr.includes(q) || r.outcome.includes(q);
		});
	}
	return filtered;
}
// src/modules/bacbo/streakEngine.ts
function createEmptySide(outcome, label) {
	return {
		outcome,
		label,
		currentStreak: 0,
		maxHistoricalStreak: 0,
		byLength: [
			{
				length: 2,
				label: "2x"
			},
			{
				length: 3,
				label: "3x"
			},
			{
				length: 4,
				label: "4x"
			},
			{
				length: 5,
				label: "5x+"
			}
		].map((b) => ({
			length: b.length,
			label: b.label,
			occurrences: 0,
			endedCount: 0,
			followedBy: {
				P: 0,
				B: 0,
				T: 0
			}
		}))
	};
}
function getBucket(byLength, len) {
	if (len < 2) return null;
	if (len === 2) return byLength[0];
	if (len === 3) return byLength[1];
	if (len === 4) return byLength[2];
	return byLength[3];
}
function analyzeSurf(rounds, bySide) {
	if (rounds.length < 2) return {
		status: "SEM_SURF",
		side: null,
		length: 0,
		tieBridged: false,
		tiePaused: false,
		blockedBySixRule: false,
		continuationProbPct: 0,
		breakProbPct: 0,
		sampleCount: 0,
		recommendation: "NEUTRO",
		summary: "Aguardando mais rodadas para leitura de Surf (sequência da mesma cor)."
	};
	let idx = rounds.length - 1;
	let tieBridged = false;
	let tiePaused = false;
	let side = null;
	let effectiveLen = 0;
	if (rounds[idx].outcome === "T") {
		let k = idx - 1;
		if (k >= 0 && rounds[k].outcome !== "T") {
			const candidate = rounds[k].outcome;
			let runBeforeTie = 0;
			while (k >= 0 && rounds[k].outcome === candidate) {
				runBeforeTie++;
				k--;
			}
			if (runBeforeTie >= 2) {
				side = candidate;
				effectiveLen = runBeforeTie;
				tieBridged = true;
				tiePaused = true;
			}
		}
	} else {
		side = rounds[idx].outcome;
		while (idx >= 0) {
			const out = rounds[idx].outcome;
			if (out === side) {
				effectiveLen++;
				idx--;
			} else if (out === "T" && !tieBridged && idx - 1 >= 0 && rounds[idx - 1].outcome === side) {
				tieBridged = true;
				idx--;
			} else break;
		}
	}
	if (!side || effectiveLen < 2) return {
		status: "SEM_SURF",
		side: null,
		length: effectiveLen,
		tieBridged: false,
		tiePaused: false,
		blockedBySixRule: false,
		continuationProbPct: 0,
		breakProbPct: 0,
		sampleCount: 0,
		recommendation: "NEUTRO",
		summary: "Sem Surf ativo no momento (mesa sem corrida 2x+ na mesma cor)."
	};
	const opp = side === "P" ? "B" : "P";
	const sideName = side === "P" ? "Azul (Jogador)" : "Vermelho (Banca)";
	if (tiePaused) return {
		status: "PAUSA_EMPATE",
		side,
		length: effectiveLen,
		tieBridged: true,
		tiePaused: true,
		blockedBySixRule: false,
		continuationProbPct: 50,
		breakProbPct: 50,
		sampleCount: 0,
		recommendation: "PAUSAR_EMPATE",
		summary: `Empate saiu após ${effectiveLen}x ${sideName}. Pausar 1 jogada para confirmar se o Surf continua.`
	};
	if (effectiveLen >= 6) return {
		status: "BLOQUEADO_6_MAIS",
		side,
		length: effectiveLen,
		tieBridged,
		tiePaused: false,
		blockedBySixRule: true,
		continuationProbPct: 50,
		breakProbPct: 50,
		sampleCount: 0,
		recommendation: "BLOQUEADO",
		summary: `BLOQUEADO (${effectiveLen}ª casa seguida de ${sideName}): a partir da 6ª casa fica proibido apostar a favor ou contra.`
	};
	const checkLen = Math.min(effectiveLen, 4);
	let continued = 0;
	let broke = 0;
	let run = 0;
	for (let i = 0; i < rounds.length - 1; i++) {
		const out = rounds[i].outcome;
		if (out === side) run++;
		else if (out !== "T") run = 0;
		if (run >= checkLen && rounds[i].outcome === side) {
			const next = rounds[i + 1].outcome;
			if (next === side) continued++;
			else if (next === opp) broke++;
		}
	}
	const totalSamples = continued + broke;
	const maxHist = Math.max(2, bySide[side].maxHistoricalStreak);
	const continuationProbPct = totalSamples > 0 ? Number((continued / totalSamples * 100).toFixed(1)) : effectiveLen >= 3 ? 62 : 50;
	const breakProbPct = totalSamples > 0 ? Number((broke / totalSamples * 100).toFixed(1)) : 100 - continuationProbPct;
	const twoBucket = bySide[side].byLength[0];
	const twoToThreeCount = bySide[side].byLength[1].occurrences + bySide[side].byLength[2].occurrences + bySide[side].byLength[3].occurrences;
	const twoEndedAtTwo = twoBucket.endedCount;
	const surfBirthRate = twoToThreeCount + twoEndedAtTwo > 0 ? twoToThreeCount / (twoToThreeCount + twoEndedAtTwo) : .48;
	if (effectiveLen >= 3) {
		if (effectiveLen === 5 || totalSamples >= 3 && breakProbPct >= 62 || effectiveLen >= Math.max(5, maxHist) && totalSamples >= 2 && broke > continued) return {
			status: "RISCO_QUEBRA",
			side,
			length: effectiveLen,
			tieBridged,
			tiePaused: false,
			blockedBySixRule: false,
			continuationProbPct,
			breakProbPct,
			sampleCount: totalSamples,
			recommendation: "QUEBRAR",
			summary: `Alerta de Quebra (${effectiveLen}ª casa ${sideName}): zona de exaustão antes do bloqueio da 6ª casa (${breakProbPct.toFixed(0)}% quebras).`
		};
		return {
			status: "SURF_ATIVO",
			side,
			length: effectiveLen,
			tieBridged,
			tiePaused: false,
			blockedBySixRule: false,
			continuationProbPct,
			breakProbPct,
			sampleCount: totalSamples,
			recommendation: "SURFAR",
			summary: `Surf ideal de ${sideName} na ${effectiveLen}ª casa${tieBridged ? " (pós-ponte Empate)" : ""} · continuação ${continuationProbPct.toFixed(0)}%.`
		};
	}
	if (surfBirthRate >= .45 || totalSamples >= 2 && continued >= broke) return {
		status: "INICIO_SURF",
		side,
		length: effectiveLen,
		tieBridged,
		tiePaused: false,
		blockedBySixRule: false,
		continuationProbPct: Math.max(continuationProbPct, Number((surfBirthRate * 100).toFixed(1))),
		breakProbPct: 100 - Math.max(continuationProbPct, Number((surfBirthRate * 100).toFixed(1))),
		sampleCount: totalSamples,
		recommendation: "SURFAR",
		summary: `Início de Surf em ${sideName} (2x seguidas · histórico virou 3x+ em ${(surfBirthRate * 100).toFixed(0)}%).`
	};
	return {
		status: "SEM_SURF",
		side,
		length: effectiveLen,
		tieBridged,
		tiePaused: false,
		blockedBySixRule: false,
		continuationProbPct,
		breakProbPct,
		sampleCount: totalSamples,
		recommendation: "QUEBRAR",
		summary: `${sideName} 2x tende a quebrar nesta mesa (virou 3x+ apenas ${(surfBirthRate * 100).toFixed(0)}%).`
	};
}
function analyzeStreaks(rounds) {
	const bySide = {
		P: createEmptySide("P", "Azul (Jogador)"),
		B: createEmptySide("B", "Vermelho (Banca)"),
		T: createEmptySide("T", "Amarelo (Empate)")
	};
	if (rounds.length === 0) return {
		currentSide: null,
		currentLength: 0,
		bySide,
		recentRuns: [],
		surf: analyzeSurf([], bySide)
	};
	const runs = [];
	let runOutcome = rounds[0].outcome;
	let runLen = 1;
	for (let i = 1; i < rounds.length; i++) {
		const cur = rounds[i].outcome;
		if (cur === runOutcome) runLen++;
		else {
			runs.push({
				outcome: runOutcome,
				length: runLen,
				endedAtRound: rounds[i - 1].roundNumber,
				nextOutcome: cur
			});
			runOutcome = cur;
			runLen = 1;
		}
	}
	runs.push({
		outcome: runOutcome,
		length: runLen,
		endedAtRound: rounds[rounds.length - 1].roundNumber,
		nextOutcome: null
	});
	for (const r of runs) {
		const side = bySide[r.outcome];
		if (r.length > side.maxHistoricalStreak) side.maxHistoricalStreak = r.length;
		if (r.length >= 2) {
			const bucket = getBucket(side.byLength, r.length);
			if (bucket) {
				bucket.occurrences++;
				if (r.nextOutcome !== null) {
					bucket.endedCount++;
					bucket.followedBy[r.nextOutcome]++;
				}
			}
		}
	}
	const lastRun = runs[runs.length - 1];
	bySide[lastRun.outcome].currentStreak = lastRun.length;
	return {
		currentSide: lastRun.outcome,
		currentLength: lastRun.length,
		bySide,
		recentRuns: runs.filter((r) => r.length >= 2).slice(-8).reverse().map((r) => ({
			outcome: r.outcome,
			length: r.length,
			endedAtRound: r.endedAtRound
		})),
		surf: analyzeSurf(rounds, bySide)
	};
}
// src/modules/bacbo/tieAnalyzer.ts
var DICE_SUM_WAYS = {
	2: 1,
	3: 2,
	4: 3,
	5: 4,
	6: 5,
	7: 6,
	8: 5,
	9: 4,
	10: 3,
	11: 2,
	12: 1
};
var THEORETICAL_TOTAL_OUTCOMES = 1296;
var THEORETICAL_TIE_RATE_PCT = 146 / THEORETICAL_TOTAL_OUTCOMES * 100;
var THEORETICAL_PLAYER_RATE_PCT = 575 / THEORETICAL_TOTAL_OUTCOMES * 100;
var THEORETICAL_BANKER_RATE_PCT = 575 / THEORETICAL_TOTAL_OUTCOMES * 100;
function analyzeTies(rounds) {
	const totalRounds = rounds.length;
	const tieIndices = [];
	const totalCounts = /* @__PURE__ */ new Map();
	for (let t = 2; t <= 12; t++) totalCounts.set(t, 0);
	let totalTies = 0;
	for (let i = 0; i < totalRounds; i++) {
		const r = rounds[i];
		if (r.outcome === "T") {
			totalTies++;
			tieIndices.push(i);
			const tSum = r.winningTotal ?? (r.playerTotal !== null && r.playerTotal === r.bankerTotal ? r.playerTotal : null);
			if (tSum !== null && tSum >= 2 && tSum <= 12) totalCounts.set(tSum, (totalCounts.get(tSum) ?? 0) + 1);
		}
	}
	const roundsSinceLastTie = tieIndices.length === 0 ? totalRounds : totalRounds - 1 - tieIndices[tieIndices.length - 1];
	const intervals = [];
	for (let k = 1; k < tieIndices.length; k++) intervals.push(tieIndices[k] - tieIndices[k - 1] - 1);
	const meanInterval = intervals.length > 0 ? intervals.reduce((acc, v) => acc + v, 0) / intervals.length : null;
	let maxInterval = intervals.length > 0 ? Math.max(...intervals) : 0;
	if (tieIndices.length > 0) maxInterval = Math.max(maxInterval, tieIndices[0], roundsSinceLastTie);
	else maxInterval = totalRounds;
	const calcWindowPct = (w) => {
		if (totalRounds === 0) return 0;
		const slice = rounds.slice(Math.max(0, totalRounds - w));
		return slice.filter((r) => r.outcome === "T").length / slice.length * 100;
	};
	const observedTieRatePct = totalRounds > 0 ? totalTies / totalRounds * 100 : 0;
	const byTotal = [];
	for (let s = 2; s <= 12; s++) {
		const count = totalCounts.get(s) ?? 0;
		const ways = DICE_SUM_WAYS[s];
		const theoreticalPct = ways * ways / THEORETICAL_TOTAL_OUTCOMES * 100;
		byTotal.push({
			total: s,
			count,
			observedPct: totalRounds > 0 ? count / totalRounds * 100 : 0,
			theoreticalPct
		});
	}
	const alerts = [];
	if (totalTies > 0 && roundsSinceLastTie <= 3) alerts.push({
		code: "RECENT_TIE",
		title: "EMPATE RECENTE",
		description: roundsSinceLastTie === 0 ? "Ocorreu um empate na rodada atual." : `Ocorreu um empate há ${roundsSinceLastTie} rodada(s).`
	});
	if (totalRounds > 20 && roundsSinceLastTie > 20) alerts.push({
		code: "DELAYED_20_PLUS",
		title: "EMPATE ATRASADO: mais de 20 rodadas sem ocorrência",
		description: `${roundsSinceLastTie} rodadas consecutivas sem empate (referência teórica ≈ 1 em cada 8.9 rodadas).`
	});
	else if (meanInterval !== null && roundsSinceLastTie > meanInterval && totalRounds >= 15) alerts.push({
		code: "ABOVE_AVG_INTERVAL",
		title: "EMPATE ACIMA DO INTERVALO MÉDIO",
		description: `Intervalo atual (${roundsSinceLastTie}) ultrapassou a média observada (${meanInterval.toFixed(1)} rodadas).`
	});
	const lastRecord = totalRounds > 0 ? rounds[totalRounds - 1] : null;
	const rareTieTotalHit = lastRecord?.outcome === "T" && lastRecord.winningTotal !== null && [
		2,
		3,
		11,
		12
	].includes(lastRecord.winningTotal);
	const consecutiveTies = totalRounds >= 2 && rounds[totalRounds - 1].outcome === "T" && rounds[totalRounds - 2].outcome === "T";
	const strongDeviation = totalRounds >= 35 && Math.abs(observedTieRatePct - 11.265432098765432) >= 7.5;
	if (rareTieTotalHit || consecutiveTies || strongDeviation) {
		const reasons = [];
		if (consecutiveTies) reasons.push("empates consecutivos (prob. ≈ 1.27%)");
		if (rareTieTotalHit && lastRecord?.winningTotal) reasons.push(`empate raro com total ${lastRecord.winningTotal}`);
		if (strongDeviation) reasons.push(`frequência observada (${observedTieRatePct.toFixed(1)}%) distante da base (${THEORETICAL_TIE_RATE_PCT.toFixed(1)}%)`);
		alerts.push({
			code: "UNUSUAL_STAT",
			title: "EMPATE ESTATISTICAMENTE INCOMUM",
			description: reasons.join(" · ")
		});
	}
	return {
		totalRounds,
		totalTies,
		roundsSinceLastTie,
		observedTieRatePct,
		theoreticalTieRatePct: THEORETICAL_TIE_RATE_PCT,
		meanInterval,
		maxInterval,
		last50TiePct: calcWindowPct(50),
		last100TiePct: calcWindowPct(100),
		last500TiePct: calcWindowPct(500),
		byTotal,
		alerts,
		independenceNote: "Nota estatística: um empate atrasado não aumenta a probabilidade do próximo lançamento. Cada rodada usa dados independentes (probabilidade teórica fixa de empate = 11.27%)."
	};
}
// src/modules/bacbo/strategyEngine.ts
function makeInactive(id, name, reason, patternTag = "Geral") {
	return {
		strategyId: id,
		strategyName: name,
		active: false,
		suggestion: "NONE",
		reason,
		patternTag,
		confidenceScore: 0
	};
}
function clamp(v, min, max) {
	return Math.max(min, Math.min(max, v));
}
function sideNamePt(side) {
	if (side === "P") return "Azul";
	if (side === "B") return "Vermelho";
	return "Amarelo";
}
function detectMarketRegime(rounds) {
	if (rounds.length < 6) return {
		regime: "EQUILIBRADO",
		label: "Amostra inicial em recolha"
	};
	const pbOnly = rounds.slice(-16).map((r) => r.outcome).filter((o) => o !== "T");
	if (pbOnly.length < 5) return {
		regime: "EQUILIBRADO",
		label: "Alta incidência de Empates recentes"
	};
	let switches = 0;
	let maxRun = 1;
	let curRun = 1;
	let doubleRuns = 0;
	for (let i = 1; i < pbOnly.length; i++) if (pbOnly[i] !== pbOnly[i - 1]) {
		switches++;
		if (curRun === 2) doubleRuns++;
		curRun = 1;
	} else {
		curRun++;
		if (curRun > maxRun) maxRun = curRun;
	}
	if (curRun === 2) doubleRuns++;
	const switchRate = switches / Math.max(1, pbOnly.length - 1);
	if (maxRun >= 4 || curRun >= 3 && switchRate <= .48) return {
		regime: "SURF_TENDENCIA",
		label: `Mesa em Surf / Tendência (${curRun >= 3 ? `${curRun}x ativos` : `máx ${maxRun}x`})`
	};
	if (switchRate >= .72) return {
		regime: "ALTERNANCIA",
		label: `Mesa em Alternância / Ping-Pong (${Math.round(switchRate * 100)}% trocas)`
	};
	if (doubleRuns >= 3) return {
		regime: "BLOCOS_REPETICAO",
		label: "Mesa em Blocos 2x / Sniper"
	};
	return {
		regime: "EQUILIBRADO",
		label: "Mesa Mista / Equilibrada"
	};
}
function detectTieGeometry(rounds) {
	const n = rounds.length;
	if (n < 4) return {
		active: false,
		reason: null,
		boost: 0
	};
	const last = rounds[n - 1];
	const prev1 = rounds[n - 2];
	if (rounds[n - 3].outcome === "T" && prev1.outcome !== "T" && last.outcome !== "T") {
		if (n >= 5 && rounds[n - 5]?.outcome === "T") return {
			active: true,
			reason: "Arco de Empate simétrico detetado (saltando casas na grelha)",
			boost: .28
		};
	}
	const nextIdx = n;
	const alignedHits = [
		nextIdx - 6,
		nextIdx - 5,
		nextIdx - 7
	].filter((idx) => idx >= 0 && rounds[idx]?.outcome === "T").length;
	if (alignedHits >= 2) return {
		active: true,
		reason: `Geometria de Empate Seco alinhada na grelha (${alignedHits} pontos em linha/diagonal)`,
		boost: .34
	};
	if (last.winningTotal !== null && prev1.winningTotal !== null && last.winningTotal === prev1.winningTotal && last.outcome !== "T" && prev1.outcome !== "T" && last.outcome !== prev1.outcome) return {
		active: true,
		reason: `Números iguais em cores opostas (${prev1.winningTotal} ${sideNamePt(prev1.outcome)} -> ${last.winningTotal} ${sideNamePt(last.outcome)}): alerta de Empate`,
		boost: .28
	};
	return {
		active: false,
		reason: null,
		boost: 0
	};
}
function computeTiePressure(rounds) {
	if (rounds.length === 0) return {
		pressure: 0,
		tiesLast10: 0,
		tiesLast15: 0,
		roundsSinceLastTie: 0,
		reason: null
	};
	const n = rounds.length;
	const last10 = rounds.slice(-10);
	const last15 = rounds.slice(-15);
	const tiesLast10 = last10.filter((r) => r.outcome === "T").length;
	const tiesLast15 = last15.filter((r) => r.outcome === "T").length;
	const obsTieRate = rounds.filter((r) => r.outcome === "T").length / n;
	let roundsSinceLastTie = n;
	for (let i = n - 1; i >= 0; i--) if (rounds[i].outcome === "T") {
		roundsSinceLastTie = n - 1 - i;
		break;
	}
	let pressure = 0;
	const reasons = [];
	if (tiesLast10 >= 2) {
		pressure += .42;
		reasons.push(`${tiesLast10} empates nas últimas 10 jogadas`);
	} else if (tiesLast15 >= 3) {
		pressure += .3;
		reasons.push(`${tiesLast15} empates nas últimas 15 jogadas`);
	}
	if (roundsSinceLastTie >= 16 && n >= 16) {
		pressure += .42;
		reasons.push(`${roundsSinceLastTie} jogadas sem Amarelo (Empate)`);
	} else if (roundsSinceLastTie >= 10 && n >= 12) {
		pressure += .28;
		reasons.push(`${roundsSinceLastTie} jogadas desde o último Amarelo`);
	}
	if (rounds[n - 1].outcome === "T" && obsTieRate >= .11) {
		pressure += .18;
		reasons.push("Empate acabou de sair (risco de transição)");
	}
	const geo = detectTieGeometry(rounds);
	if (geo.active && geo.reason) {
		pressure += geo.boost;
		reasons.push(geo.reason);
	}
	if (n >= 20 && obsTieRate >= .14) pressure += .14;
	return {
		pressure: clamp(pressure, 0, 1),
		tiesLast10,
		tiesLast15,
		roundsSinceLastTie,
		reason: reasons.length > 0 ? reasons.join(" · ") : null
	};
}
var BACBO_STRATEGIES = [
	{
		id: "sniper_2x2x2",
		name: "Método Sniper (2x2x2)",
		description: "Deteta 3 casais consecutivos alternados (ex: 2 Vermelhos → 2 Azuis → 2 Vermelhos) para entrar em Tiro Seco (G0 / máx G1).",
		activationConditions: "Formação 2-2-1 ou 2-2-2 sem Empates na janela recente.",
		evaluate: (rounds) => {
			const id = "sniper_2x2x2";
			const name = "Método Sniper (2x2x2)";
			if (rounds.length < 5) return makeInactive(id, name, "Mínimo 5 rodadas para leitura Sniper 2x2x2", "Sniper 2x2x2");
			const tail5 = rounds.slice(-5).map((r) => r.outcome);
			if (!tail5.includes("T")) {
				if (tail5[0] === tail5[1] && tail5[2] === tail5[3] && tail5[0] !== tail5[2] && tail5[4] === tail5[0]) {
					const target = tail5[4];
					return {
						strategyId: id,
						strategyName: name,
						active: true,
						suggestion: target,
						reason: `Sniper 2x2x2 em formação (${tail5.join("-")}): entrar em ${sideNamePt(target)} para completar o 3º casal (G0 / máx G1)`,
						patternTag: "Sniper 2x2x2",
						confidenceScore: .84
					};
				}
			}
			if (rounds.length >= 6) {
				const tail6 = rounds.slice(-6).map((r) => r.outcome);
				if (!tail6.includes("T")) {
					if (tail6[0] === tail6[1] && tail6[2] === tail6[3] && tail6[4] === tail6[5] && tail6[0] !== tail6[2] && tail6[2] !== tail6[4]) {
						const lastSide = tail6[5];
						return {
							strategyId: id,
							strategyName: name,
							active: true,
							suggestion: lastSide,
							reason: `Sniper 2x2x2 completo (${tail6.join("-")}): continuidade na 3ª casa de ${sideNamePt(lastSide)} (G0 / máx G1)`,
							patternTag: "Sniper 2x2x2",
							confidenceScore: .78
						};
					}
				}
			}
			return makeInactive(id, name, "Sem formação 2x2x2 ativa", "Sniper 2x2x2");
		}
	},
	{
		id: "escadinha_3_2_1",
		name: "Padrão Escadinha (3-2-1)",
		description: "Sequência decrescente (3 de uma cor → 2 da oposta → 1 da inicial) indicando quebra imediata do menor degrau. Anulado se houver Empate.",
		activationConditions: "Sequência exata 3-2-1 sem Empates nas últimas 6 jogadas.",
		evaluate: (rounds) => {
			const id = "escadinha_3_2_1";
			const name = "Padrão Escadinha (3-2-1)";
			if (rounds.length < 6) return makeInactive(id, name, "Mínimo 6 rodadas para Escadinha 3-2-1", "Escadinha");
			const tail6 = rounds.slice(-6).map((r) => r.outcome);
			if (tail6.includes("T")) return makeInactive(id, name, "Empate invalidou a formação da Escadinha", "Escadinha");
			const is321 = tail6[0] === tail6[1] && tail6[1] === tail6[2] && tail6[3] === tail6[4] && tail6[2] !== tail6[3] && tail6[5] === tail6[0];
			const preCheck = rounds.length >= 7 ? rounds[rounds.length - 7].outcome !== tail6[0] : true;
			if (is321 && preCheck) {
				const opp = tail6[5] === "P" ? "B" : "P";
				return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: opp,
					reason: `Escadinha 3-2-1 (${tail6.join("-")}): quebra imediata do degrau 1 para ${sideNamePt(opp)}`,
					patternTag: "Escadinha 3-2-1",
					confidenceScore: .78
				};
			}
			return makeInactive(id, name, "Sem formação decrescente 3-2-1", "Escadinha");
		}
	},
	{
		id: "surf_mesma_cor",
		name: "Surf (3ª–4ª Casa + Regra Empate)",
		description: "Segue fluxo ativo da mesma cor na 3ª e 4ª casas, pausa 1 rodada após Empate e bloqueia totalmente a partir da 6ª casa.",
		activationConditions: "Sequência ativa entre 2x e 4x (bloqueado em 6x+ ou pós-Empate).",
		evaluate: (rounds) => {
			const id = "surf_mesma_cor";
			const name = "Surf (3ª–4ª Casa + Regra Empate)";
			if (rounds.length < 3) return makeInactive(id, name, "Mínimo 3 rodadas necessárias", "Surf");
			const surf = analyzeStreaks(rounds).surf;
			if (surf.blockedBySixRule || surf.tiePaused) return makeInactive(id, name, surf.summary, "Surf");
			if (!surf.side || surf.status !== "SURF_ATIVO" && surf.status !== "INICIO_SURF") return makeInactive(id, name, surf.summary, "Surf");
			const sideLabel = sideNamePt(surf.side);
			const conf = surf.status === "SURF_ATIVO" ? clamp(.68 + (surf.continuationProbPct - 50) * .006, .64, .86) : clamp(.56 + (surf.continuationProbPct - 48) * .005, .54, .72);
			return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: surf.side,
				reason: surf.status === "SURF_ATIVO" ? `Surf de ${sideLabel} na ${surf.length}ª casa (janela ideal 3ª–4ª · cont. ${surf.continuationProbPct.toFixed(0)}%)` : `Início de Surf em ${sideLabel} (2x seguidas · histórico vira 3x+ em ${surf.continuationProbPct.toFixed(0)}%)`,
				patternTag: "Surf",
				confidenceScore: conf
			};
		}
	},
	{
		id: "surf_breaker",
		name: "Quebra de Surf / Exaustão (5ª Casa)",
		description: "Sinaliza troca na 5ª casa antes do bloqueio da 6ª casa quando a mesa historicamente quebra nesse comprimento.",
		activationConditions: "Corrida na 5ª casa ou exaustão clara sem atingir bloqueio 6+.",
		evaluate: (rounds) => {
			const id = "surf_breaker";
			const name = "Quebra de Surf / Exaustão (5ª Casa)";
			if (rounds.length < 6) return makeInactive(id, name, "Mínimo 6 rodadas necessárias", "Quebra de Surf");
			const surf = analyzeStreaks(rounds).surf;
			if (surf.blockedBySixRule || surf.tiePaused) return makeInactive(id, name, surf.summary, "Quebra de Surf");
			if (!surf.side || surf.recommendation !== "QUEBRAR" || surf.sampleCount < 2 && surf.length < 5) return makeInactive(id, name, "Sem sinal empírico de quebra de sequência", "Quebra de Surf");
			const opp = surf.side === "P" ? "B" : "P";
			return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: opp,
				reason: `Sequência ${surf.length}x ${sideNamePt(surf.side)} em zona de exaustão (${surf.breakProbPct.toFixed(0)}% quebras para ${sideNamePt(opp)})`,
				patternTag: "Quebra de Surf",
				confidenceScore: clamp(Math.max(.6, surf.breakProbPct / 100), .58, .8)
			};
		}
	},
	{
		id: "vertical_equal_numbers",
		name: "Números Iguais na Vertical (Mesma Cor)",
		description: "Pontuação idêntica (2–12) alinhada na vertical ou coluna anterior na mesma cor → entrada no retorno dessa cor (G0 / G1).",
		activationConditions: "Última jogada com número (2–12) igual à célula acima ou coluna anterior da mesma cor.",
		evaluate: (rounds) => {
			const id = "vertical_equal_numbers";
			const name = "Números Iguais na Vertical (Mesma Cor)";
			if (rounds.length < 2) return makeInactive(id, name, "Mínimo 2 rodadas com número para comparar", "Números Verticais");
			const last = rounds[rounds.length - 1];
			if (last.winningTotal === null || last.outcome === "T") return makeInactive(id, name, "Última jogada sem número 2–12 em Azul/Vermelho", "Números Verticais");
			const prevAbove = rounds[rounds.length - 2];
			const prevRowCol = rounds.length >= 7 ? rounds[rounds.length - 7] : null;
			if (prevAbove && prevAbove.winningTotal === last.winningTotal && prevAbove.outcome === last.outcome) return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: last.outcome,
				reason: `Número ${last.winningTotal} ${sideNamePt(last.outcome)} repetido na vertical da coluna → retorno de ${sideNamePt(last.outcome)} (G0 / G1)`,
				patternTag: "Números Iguais",
				confidenceScore: .8
			};
			if (prevRowCol && prevRowCol.winningTotal === last.winningTotal && prevRowCol.outcome === last.outcome) return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: last.outcome,
				reason: `Número ${last.winningTotal} ${sideNamePt(last.outcome)} alinhado na mesma linha entre colunas → retorno de ${sideNamePt(last.outcome)}`,
				patternTag: "Números Iguais",
				confidenceScore: .77
			};
			return makeInactive(id, name, "Sem números iguais alinhados na mesma cor", "Números Verticais");
		}
	},
	{
		id: "opposite_color_equal_numbers",
		name: "Números Iguais (Cores Diferentes)",
		description: "Mesma soma (2–12) em cores opostas (ex: 9 Vermelho e 9 Azul) → retorno da 1ª cor + alerta de Empate.",
		activationConditions: "Número igual entre última jogada e célula anterior/adjacente de cor oposta.",
		evaluate: (rounds) => {
			const id = "opposite_color_equal_numbers";
			const name = "Números Iguais (Cores Diferentes)";
			if (rounds.length < 2) return makeInactive(id, name, "Mínimo 2 rodadas com número", "Números Opostos");
			const last = rounds[rounds.length - 1];
			if (last.winningTotal === null || last.outcome === "T") return makeInactive(id, name, "Última jogada sem número válido em Azul/Vermelho", "Números Opostos");
			const candidates = [rounds[rounds.length - 2], rounds.length >= 7 ? rounds[rounds.length - 7] : null].filter((r) => Boolean(r));
			for (const prev of candidates) if (prev.winningTotal === last.winningTotal && prev.outcome !== "T" && prev.outcome !== last.outcome) return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: prev.outcome,
				reason: `Mesmo número ${last.winningTotal} em cores opostas (${sideNamePt(prev.outcome)} → ${sideNamePt(last.outcome)}): retorno para ${sideNamePt(prev.outcome)} + alerta de Empate`,
				patternTag: "Números Opostos",
				confidenceScore: .72
			};
			return makeInactive(id, name, "Sem números iguais entre cores opostas", "Números Opostos");
		}
	},
	{
		id: "alternation_pingpong",
		name: "Alternância (Azul ↔ Vermelho)",
		description: "Troca frequente entre Azul e Vermelho sem sequências longas; ignora/pausa 1 rodada quando surge Empate.",
		activationConditions: "Alternância limpa de 3+ lados (ou retomada pós-pausa de 1 Empate).",
		evaluate: (rounds) => {
			const id = "alternation_pingpong";
			const name = "Alternância (Azul ↔ Vermelho)";
			if (rounds.length < 3) return makeInactive(id, name, "Mínimo 3 rodadas necessárias", "Ping-Pong");
			const last = rounds[rounds.length - 1].outcome;
			if (last === "T") return makeInactive(id, name, "Empate recente: aguardar 1 jogada para confirmar se alternância continua", "Ping-Pong");
			const tail3 = rounds.slice(-3).map((r) => r.outcome);
			let isAlt = !tail3.includes("T") && tail3[0] !== tail3[1] && tail3[1] !== tail3[2];
			if (!isAlt && rounds.length >= 4 && rounds[rounds.length - 2].outcome === "T") {
				const a = rounds[rounds.length - 4].outcome;
				const b = rounds[rounds.length - 3].outcome;
				const c = rounds[rounds.length - 1].outcome;
				if (a !== "T" && b !== "T" && a !== b && b !== c) isAlt = true;
			}
			if (!isAlt) return makeInactive(id, name, "Sem alternância ativa nas últimas rodadas", "Ping-Pong");
			let altCont = 0;
			let altBreak = 0;
			for (let i = 3; i < rounds.length; i++) {
				const a = rounds[i - 3].outcome;
				const b = rounds[i - 2].outcome;
				const c = rounds[i - 1].outcome;
				const d = rounds[i].outcome;
				if (a !== "T" && b !== "T" && c !== "T" && a !== b && b !== c) {
					if (d === (c === "P" ? "B" : "P")) altCont++;
					else if (d === c) altBreak++;
				}
			}
			const expectedFlip = last === "P" ? "B" : "P";
			if (altCont + altBreak >= 4 && altBreak > altCont + 1) return makeInactive(id, name, `Alternância tem quebrado nesta mesa (${altCont}/${altCont + altBreak})`, "Ping-Pong");
			const conf = altCont + altBreak >= 3 ? clamp(altCont / (altCont + altBreak), .58, .79) : .64;
			return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: expectedFlip,
				reason: `Alternância ativa aponta troca para ${sideNamePt(expectedFlip)}`,
				patternTag: "Ping-Pong",
				confidenceScore: conf
			};
		}
	},
	{
		id: "xadrez_posicional",
		name: "Xadrez Posicional & Memória (Linha/Zona)",
		description: "Analisa posição/zona na grelha Bead Plate (Início/Meio/Fim), paridade xadrez e transições históricas (Número + Cor).",
		activationConditions: "Viés posicional claro na linha/zona ou transição aprendida >= 58%.",
		evaluate: (rounds, context) => {
			const id = "xadrez_posicional";
			const name = "Xadrez Posicional & Memória (Linha/Zona)";
			if (rounds.length < 6) return makeInactive(id, name, "Mínimo 6 rodadas para leitura posicional Xadrez", "Xadrez");
			const nextIdx = rounds.length;
			const nextRow = nextIdx % 6;
			const nextParity = (nextRow + Math.floor(nextIdx / 6)) % 2;
			const last = rounds[rounds.length - 1];
			if (last.winningTotal !== null) {
				let pC = 0;
				let bC = 0;
				for (let i = 0; i < rounds.length - 1; i++) if (rounds[i].winningTotal === last.winningTotal && rounds[i].outcome === last.outcome) {
					if (rounds[i + 1].outcome === "P") pC++;
					else if (rounds[i + 1].outcome === "B") bC++;
				}
				const memTrans = context?.persistentMemory?.numberColorTransitions?.[makeNumberColorKey(last.winningTotal, last.outcome)];
				if (memTrans) {
					pC += memTrans.P ?? 0;
					bC += memTrans.B ?? 0;
				}
				const tot = pC + bC;
				if (tot >= 4) {
					const pB = (pC + 2) / (tot + 4);
					const bB = (bC + 2) / (tot + 4);
					const best = Math.max(pB, bB);
					if (best >= .58) {
						const pick = pB > bB ? "P" : "B";
						return {
							strategyId: id,
							strategyName: name,
							active: true,
							suggestion: pick,
							reason: `Memória [${last.winningTotal} ${sideNamePt(last.outcome)}] aponta ${sideNamePt(pick)} (${Math.max(pC, bC)}/${tot} · ${Math.round(best * 100)}%)`,
							patternTag: "Xadrez",
							confidenceScore: clamp(best, .58, .84)
						};
					}
				}
			}
			if (rounds.length >= 12) {
				const rowHistory = rounds.filter((_, idx) => idx % 6 === nextRow);
				const rP = rowHistory.filter((r) => r.outcome === "P").length;
				const rB = rowHistory.filter((r) => r.outcome === "B").length;
				const rTot = rP + rB;
				if (rTot >= 3 && Math.abs(rP - rB) >= 2) {
					const pick = rP > rB ? "P" : "B";
					const score = (Math.max(rP, rB) + 1) / (rTot + 2);
					if (score >= .58) return {
						strategyId: id,
						strategyName: name,
						active: true,
						suggestion: pick,
						reason: `Xadrez Linha ${nextRow + 1} favorece ${sideNamePt(pick)} (${Math.max(rP, rB)}/${rTot})`,
						patternTag: "Xadrez",
						confidenceScore: clamp(score, .58, .8)
					};
				}
				const parityHist = rounds.filter((_, idx) => (idx % 6 + Math.floor(idx / 6)) % 2 === nextParity);
				const xP = parityHist.filter((r) => r.outcome === "P").length;
				const xB = parityHist.filter((r) => r.outcome === "B").length;
				const xTot = xP + xB;
				if (xTot >= 6 && Math.abs(xP - xB) >= 3) {
					const pick = xP > xB ? "P" : "B";
					const score = (Math.max(xP, xB) + 2) / (xTot + 4);
					if (score >= .58) return {
						strategyId: id,
						strategyName: name,
						active: true,
						suggestion: pick,
						reason: `Casa diagonal Xadrez (${nextParity === 0 ? "Par" : "Ímpar"}) favorece ${sideNamePt(pick)} (${Math.max(xP, xB)}/${xTot})`,
						patternTag: "Xadrez",
						confidenceScore: clamp(score, .58, .78)
					};
				}
			}
			return makeInactive(id, name, "Sem viés posicional Xadrez dominante", "Xadrez");
		}
	},
	{
		id: "number_color_sequences",
		name: "Sequências [Número, Cor] 2–12",
		description: "Analisa transições exatas como \"8 Azul → 7 Vermelho\", força numérica recente e faixas (Alta 9–12 / Baixa 2–5).",
		activationConditions: "Transição [Número, Cor] com suporte histórico >= 3 ou desvio numérico >= 56%.",
		evaluate: (rounds, context) => {
			const id = "number_color_sequences";
			const name = "Sequências [Número, Cor] 2–12";
			if (rounds.length < 4) return makeInactive(id, name, "Mínimo 4 rodadas para sequências numéricas", "Sequências 2–12");
			const last = rounds[rounds.length - 1];
			if (last.winningTotal === null) return makeInactive(id, name, "Última rodada sem número 2–12 registado", "Sequências 2–12");
			let pC = 0;
			let bC = 0;
			let tC = 0;
			for (let i = 0; i < rounds.length - 1; i++) if (rounds[i].winningTotal === last.winningTotal && rounds[i].outcome === last.outcome) {
				const nxt = rounds[i + 1].outcome;
				if (nxt === "P") pC++;
				else if (nxt === "B") bC++;
				else tC++;
			}
			const memTrans = context?.persistentMemory?.numberColorTransitions?.[makeNumberColorKey(last.winningTotal, last.outcome)];
			if (memTrans) {
				pC += memTrans.P ?? 0;
				bC += memTrans.B ?? 0;
				tC += memTrans.T ?? 0;
			}
			const pbTot = pC + bC;
			if (pbTot >= 3) {
				const pRate = (pC + 2) / (pbTot + 4);
				const bRate = (bC + 2) / (pbTot + 4);
				const best = Math.max(pRate, bRate);
				if (best >= .56) {
					const pick = pRate > bRate ? "P" : "B";
					return {
						strategyId: id,
						strategyName: name,
						active: true,
						suggestion: pick,
						reason: `Sequência [${last.winningTotal} ${sideNamePt(last.outcome)}] seguiu ${sideNamePt(pick)} em ${Math.max(pC, bC)}/${pbTot}${tC > 0 ? ` (+${tC} empates)` : ""}`,
						patternTag: "Sequências 2–12",
						confidenceScore: clamp(best, .56, .72)
					};
				}
			}
			const withNums = rounds.filter((r) => r.winningTotal !== null).slice(-6);
			if (withNums.length >= 4 && last.outcome !== "T") {
				const prev = rounds[rounds.length - 2];
				if (prev?.winningTotal !== null && prev.outcome !== "T" && prev.outcome !== last.outcome) {
					const avgNum = withNums.reduce((acc, r) => acc + (r.winningTotal ?? 7), 0) / withNums.length;
					if (last.winningTotal <= 5 && prev.winningTotal >= 8) return {
						strategyId: id,
						strategyName: name,
						active: true,
						suggestion: last.outcome,
						reason: `Queda numérica (${prev.winningTotal} ${sideNamePt(prev.outcome)} → ${last.winningTotal} ${sideNamePt(last.outcome)}, média ${avgNum.toFixed(1)}) favorece ${sideNamePt(last.outcome)}`,
						patternTag: "Sequências 2–12",
						confidenceScore: .57
					};
				}
			}
			return makeInactive(id, name, "Sem transição [Número, Cor] dominante", "Sequências 2–12");
		}
	},
	{
		id: "repetition_2_1",
		name: "Padrões de Repetição (2-1 e 2-2)",
		description: "Identifica ciclos de repetição 2-1 (P-P-B-P-P) e blocos duplos 2-2 (P-P-B-B-P-P).",
		activationConditions: "Formação 2-1 ou bloco duplo 2-2 reconhecido na cauda.",
		evaluate: (rounds) => {
			const id = "repetition_2_1";
			const name = "Padrões de Repetição (2-1 e 2-2)";
			if (rounds.length < 3) return makeInactive(id, name, "Mínimo 3 rodadas necessárias", "Padrão 2-1");
			if (rounds.length >= 5) {
				const tail5 = rounds.slice(-5).map((r) => r.outcome).join("-");
				if (tail5 === "B-B-P-B-B") return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: "P",
					reason: "Ciclo 2-1 (B-B-P-B-B -> fecha com Azul)",
					patternTag: "Padrão 2-1",
					confidenceScore: .68
				};
				if (tail5 === "P-P-B-P-P") return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: "B",
					reason: "Ciclo 2-1 (P-P-B-P-P -> fecha com Vermelho)",
					patternTag: "Padrão 2-1",
					confidenceScore: .68
				};
				if (tail5 === "P-P-B-B-P") return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: "P",
					reason: "Ciclo duplo 2-2 (P-P-B-B-P -> fecha par Azul)",
					patternTag: "Padrão 2-1",
					confidenceScore: .65
				};
				if (tail5 === "B-B-P-P-B") return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: "B",
					reason: "Ciclo duplo 2-2 (B-B-P-P-B -> fecha par Vermelho)",
					patternTag: "Padrão 2-1",
					confidenceScore: .65
				};
			}
			if (rounds.length >= 4) {
				const tail4 = rounds.slice(-4).map((r) => r.outcome).join("-");
				if (tail4 === "P-P-B-B") return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: "P",
					reason: "Bloco 2-2 (P-P-B-B -> retorno para Azul)",
					patternTag: "Padrão 2-1",
					confidenceScore: .6
				};
				if (tail4 === "B-B-P-P") return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: "B",
					reason: "Bloco 2-2 (B-B-P-P -> retorno para Vermelho)",
					patternTag: "Padrão 2-1",
					confidenceScore: .6
				};
			}
			const tail3 = rounds.slice(-3).map((r) => r.outcome).join("-");
			if (tail3 === "B-B-P") return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: "B",
				reason: "Bloco 2-1 iniciado (B-B-P -> retorno para Vermelho)",
				patternTag: "Padrão 2-1",
				confidenceScore: .56
			};
			if (tail3 === "P-P-B") return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: "P",
				reason: "Bloco 2-1 iniciado (P-P-B -> retorno para Azul)",
				patternTag: "Padrão 2-1",
				confidenceScore: .56
			};
			return makeInactive(id, name, "Sem ciclo 2-1 ou 2-2 na cauda", "Padrão 2-1");
		}
	},
	{
		id: "blocks_ngram",
		name: "Blocos Históricos Repetidos",
		description: "Consulta blocos de 2 a 4 resultados já ocorridos na mesa atual e extrai a continuação dominante.",
		activationConditions: "Bloco da cauda repetido >= 3x no histórico com maioria >= 56%.",
		evaluate: (rounds) => {
			const id = "blocks_ngram";
			const name = "Blocos Históricos Repetidos";
			if (rounds.length < 10) return makeInactive(id, name, "Mínimo 10 rodadas para validar blocos históricos", "Blocos");
			const seq = rounds.map((r) => r.outcome);
			for (const len of [
				4,
				3,
				2
			]) {
				const tail = seq.slice(-len).join("-");
				const counts = {
					P: 0,
					B: 0,
					T: 0
				};
				let matches = 0;
				for (let i = 0; i <= seq.length - len - 1; i++) if (seq.slice(i, i + len).join("-") === tail) {
					matches++;
					counts[seq[i + len]]++;
				}
				if (matches >= 3) {
					const top = counts.P > counts.B && counts.P >= counts.T ? "P" : counts.B > counts.P && counts.B >= counts.T ? "B" : null;
					if (top) {
						const conf = counts[top] / matches;
						if (conf >= .56) return {
							strategyId: id,
							strategyName: name,
							active: true,
							suggestion: top,
							reason: `Bloco ${tail} repetido ${matches}x (seguiu ${sideNamePt(top)} em ${counts[top]}/${matches})`,
							patternTag: "Repetição",
							confidenceScore: conf
						};
					}
				}
			}
			return makeInactive(id, name, "Nenhum bloco recente com predominância clara", "Blocos");
		}
	},
	{
		id: "markov_transition",
		name: "Matriz de Transição (Ordem 1 & 2)",
		description: "Calcula probabilidades condicionais após os últimos 1–2 resultados da mesa atual.",
		activationConditions: "Vantagem condicional >= 12 p.p. entre Azul e Vermelho.",
		evaluate: (rounds) => {
			const id = "markov_transition";
			const name = "Matriz de Transição (Ordem 1 & 2)";
			if (rounds.length < 6) return makeInactive(id, name, "Mínimo 6 rodadas para transição", "Alternância");
			if (rounds.length >= 12) {
				const p2 = rounds[rounds.length - 2].outcome;
				const p1 = rounds[rounds.length - 1].outcome;
				const c2 = {
					P: 0,
					B: 0,
					T: 0
				};
				for (let i = 0; i < rounds.length - 2; i++) if (rounds[i].outcome === p2 && rounds[i + 1].outcome === p1) c2[rounds[i + 2].outcome]++;
				const pb2 = c2.P + c2.B;
				if (pb2 >= 4) {
					const pShare2 = c2.P / pb2;
					const bShare2 = c2.B / pb2;
					if (Math.abs(pShare2 - bShare2) >= .18) {
						const winner = pShare2 > bShare2 ? "P" : "B";
						return {
							strategyId: id,
							strategyName: name,
							active: true,
							suggestion: winner,
							reason: `Após ${p2}-${p1}: ${sideNamePt(winner)} venceu ${Math.max(c2.P, c2.B)}/${pb2}`,
							patternTag: "Alternância",
							confidenceScore: Math.max(pShare2, bShare2)
						};
					}
				}
			}
			const last = rounds[rounds.length - 1].outcome;
			const counts = {
				P: 0,
				B: 0,
				T: 0
			};
			for (let i = 0; i < rounds.length - 1; i++) if (rounds[i].outcome === last) counts[rounds[i + 1].outcome]++;
			const pbTotal = counts.P + counts.B;
			if (pbTotal < 3) return makeInactive(id, name, "Amostra de transição insuficiente", "Alternância");
			const pShare = counts.P / pbTotal;
			const bShare = counts.B / pbTotal;
			if (Math.abs(pShare - bShare) < .12) return makeInactive(id, name, "Transição Azul/Vermelho equilibrada após último resultado", "Alternância");
			const winner = pShare > bShare ? "P" : "B";
			return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: winner,
				reason: `Após ${last}: ${sideNamePt(winner)} ocorreu ${Math.max(counts.P, counts.B)}/${pbTotal} vezes`,
				patternTag: "Alternância",
				confidenceScore: Math.max(pShare, bShare)
			};
		}
	},
	{
		id: "adaptive_learned_patterns",
		name: "Aprendizagem Dinâmica por Jogada",
		description: "Descobre e valida em tempo real as micro-regras de 2 e 3 passos com maior taxa Bayesiana de acerto.",
		activationConditions: "Micro-padrão com >= 4 ocorrências e taxa suavizada >= 56%.",
		evaluate: (rounds) => {
			const id = "adaptive_learned_patterns";
			const name = "Aprendizagem Dinâmica por Jogada";
			if (rounds.length < 12) return makeInactive(id, name, "Mínimo 12 rodadas para aprendizagem dinâmica", "Aprendizagem");
			const seq = rounds.map((r) => r.outcome);
			let bestPick = null;
			let bestScore = 0;
			let bestDesc = "";
			for (const len of [3, 2]) {
				const tail = seq.slice(-len).join("-");
				let pCount = 0;
				let bCount = 0;
				for (let i = 0; i <= seq.length - len - 1; i++) if (seq.slice(i, i + len).join("-") === tail) {
					const nxt = seq[i + len];
					if (nxt === "P") pCount++;
					else if (nxt === "B") bCount++;
				}
				const totalPB = pCount + bCount;
				if (totalPB >= 4) {
					const pBayes = (pCount + 2) / (totalPB + 4);
					const bBayes = (bCount + 2) / (totalPB + 4);
					const maxB = Math.max(pBayes, bBayes);
					if (maxB >= .56 && maxB > bestScore) {
						bestScore = maxB;
						bestPick = pBayes > bBayes ? "P" : "B";
						bestDesc = `Regra aprendida [${tail}] → ${sideNamePt(bestPick)} (${Math.max(pCount, bCount)}/${totalPB} · ${Math.round(maxB * 100)}%)`;
					}
				}
			}
			if (!bestPick) return makeInactive(id, name, "Nenhuma micro-regra aprendida com vantagem >= 56%", "Aprendizagem");
			return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: bestPick,
				reason: bestDesc,
				patternTag: "Aprendizagem",
				confidenceScore: clamp(bestScore, .56, .85)
			};
		}
	},
	{
		id: "tie_observer",
		name: "Arcos & Proteção de Empate (Amarelo)",
		description: "Deteta arcos, diagonais, clusters de Empate ou números iguais em cores opostas para ativar proteção de 10% no Empate ou entrada direta.",
		activationConditions: "Geometria de arco/diagonal, cluster recente de Amarelo ou números iguais opostos.",
		evaluate: (rounds) => {
			const id = "tie_observer";
			const name = "Arcos & Proteção de Empate (Amarelo)";
			if (rounds.length < 4) return makeInactive(id, name, "Amostra mínima de 4 rodadas para geometria de Empate", "Empates");
			const geo = detectTieGeometry(rounds);
			if (geo.active && geo.reason) return {
				strategyId: id,
				strategyName: name,
				active: true,
				suggestion: "T",
				reason: geo.reason,
				patternTag: "Empates",
				confidenceScore: .6
			};
			if (rounds.length >= 10) {
				const recent15 = rounds.slice(-15);
				const recent8 = rounds.slice(-8);
				const ties15 = recent15.filter((r) => r.outcome === "T").length;
				const ties8 = recent8.filter((r) => r.outcome === "T").length;
				if (ties15 >= 4 || ties8 >= 2 && ties15 >= 3) return {
					strategyId: id,
					strategyName: name,
					active: true,
					suggestion: "T",
					reason: `Cluster de Amarelo ativo (${ties8}/8 e ${ties15}/15 empates recentes)`,
					patternTag: "Empates",
					confidenceScore: .58
				};
			}
			return makeInactive(id, name, "Frequência e geometria de Amarelo dentro do padrão", "Empates");
		}
	}
];
function buildNumberColorSequenceInsight(rounds, persistentMemory) {
	const recentNums = rounds.filter((r) => r.winningTotal !== null).slice(-4);
	if (recentNums.length === 0) return null;
	const seqText = recentNums.map((r) => `${r.winningTotal} ${sideNamePt(r.outcome)}`).join(" → ");
	const last = recentNums[recentNums.length - 1];
	let pNext = 0;
	let bNext = 0;
	let tNext = 0;
	for (let i = 0; i < rounds.length - 1; i++) if (rounds[i].winningTotal === last.winningTotal && rounds[i].outcome === last.outcome) {
		if (rounds[i + 1].outcome === "P") pNext++;
		else if (rounds[i + 1].outcome === "B") bNext++;
		else tNext++;
	}
	const mem = last.winningTotal !== null ? persistentMemory?.numberColorTransitions?.[makeNumberColorKey(last.winningTotal, last.outcome)] : void 0;
	if (mem) {
		pNext += mem.P ?? 0;
		bNext += mem.B ?? 0;
		tNext += mem.T ?? 0;
	}
	return `Sequência [Núm, Cor]: ${seqText}${pNext + bNext + tNext >= 3 ? ` · Pós [${last.winningTotal} ${sideNamePt(last.outcome)}]: Az ${pNext} / Vm ${bNext} / Am ${tNext}` : ""}`;
}
function buildDualBetRiskSummary(side, pSidePct, pTiePct, tieProtectionPct) {
	const betOption = side === "P" ? "PT" : "BT";
	const tiePct = clamp(tieProtectionPct > 0 ? tieProtectionPct : 10, 5, 30);
	const winProbPct = Number(clamp(pSidePct + pTiePct, 45, 78).toFixed(1));
	const lossProbPct = Number(Math.max(0, 100 - winProbPct).toFixed(1));
	const netOnColorWin = Number((100 - tiePct).toFixed(1));
	const netOnTieCoverMin = Number((-10 + tiePct * 4).toFixed(1));
	const netOnTieCoverMax = Number((-10 + tiePct * 88).toFixed(1));
	const netOnLoss = Number((-(100 + tiePct)).toFixed(1));
	const expectedTieReturn = -10 + tiePct * 5.6;
	const evUnits = pSidePct / 100 * netOnColorWin + pTiePct / 100 * expectedTieReturn + lossProbPct / 100 * netOnLoss;
	const expectedValuePct = Number((evUnits / (100 + tiePct) * 100).toFixed(2));
	return {
		betOption,
		primaryLabel: side === "P" ? "Azul + Amarelo" : "Vermelho + Amarelo",
		winProbPct,
		primaryColorProbPct: Number(pSidePct.toFixed(1)),
		tieCoverProbPct: Number(pTiePct.toFixed(1)),
		lossProbPct,
		netOnColorWin,
		netOnTieCoverMin,
		netOnTieCoverMax,
		netOnLoss,
		expectedValuePct,
		riskSummary: `Cobre ${winProbPct.toFixed(1)}% (${pSidePct.toFixed(1)}% cor + ${pTiePct.toFixed(1)}% empate). Se der Empate, devolve 90% da cor + ${tiePct}% × (4× a 88×) = +${netOnTieCoverMin.toFixed(0)}% a +${netOnTieCoverMax.toFixed(0)}% da stake.`
	};
}
function evaluateChessScenarios(pSide, surfLength, surfSide, blockedBySixRule, tiePaused, tiePressure, tieProtectionPct, scoreDiffPB, topPB) {
	const pP = pSide.P / 100;
	const pB = pSide.B / 100;
	const pT = pSide.T / 100;
	const tieRatio = clamp(tieProtectionPct > 0 ? tieProtectionPct : 10, 5, 30) / 100;
	const branches = [];
	if (!blockedBySixRule) for (const side of ["P", "B"]) {
		const pWin = side === "P" ? pP : pB;
		const pLose = side === "P" ? pB : pP;
		const evSingle = (pWin * 1 + pT * -.1 + pLose * -1) * 100;
		const trapPenalty = surfSide === side && surfLength >= 5 ? -18 : surfSide && surfSide !== side && surfLength >= 3 ? -8 : 0;
		const edgeBonus = side === topPB ? Math.min(10, scoreDiffPB * 6) : -Math.min(8, scoreDiffPB * 5);
		const lookahead = Number(clamp(evSingle * 1.8 + (pWin - .4437) * 180 + trapPenalty + edgeBonus - (tiePaused ? 12 : 0), -40, 40).toFixed(1));
		branches.push({
			action: side,
			actionLabel: formatBetOptionLabel(side),
			winCoverProbPct: Number((pWin * 100).toFixed(1)),
			expectedValuePct: Number(evSingle.toFixed(2)),
			worstCaseImpactPct: -100,
			lookaheadScore: lookahead,
			note: `Vitória ${sideNamePt(side)} (${(pWin * 100).toFixed(1)}%) · Risco Empate perde 10% · Cor oposta -100%`
		});
		const dualAction = side === "P" ? "PT" : "BT";
		const evDual = (pWin * (1 - tieRatio) + pT * (-.1 + tieRatio * 5.6) + pLose * -(1 + tieRatio)) / (1 + tieRatio) * 100;
		const dualBonus = tiePressure >= .24 ? 10 : pT >= .115 ? 7 : 3;
		const dualLookahead = Number(clamp(evDual * 1.8 + (pWin + pT - .5563) * 150 + trapPenalty + edgeBonus + dualBonus - (tiePaused ? 10 : 0), -40, 45).toFixed(1));
		branches.push({
			action: dualAction,
			actionLabel: formatBetOptionLabel(dualAction),
			winCoverProbPct: Number(((pWin + pT) * 100).toFixed(1)),
			expectedValuePct: Number(evDual.toFixed(2)),
			worstCaseImpactPct: Number((-(1 + tieRatio) * 100).toFixed(0)),
			lookaheadScore: dualLookahead,
			note: `Cobre ${sideNamePt(side)} + Empate (${((pWin + pT) * 100).toFixed(1)}%) · Escudo de empate 4×–88×`
		});
	}
	const evTie = (pT * 5.6 - (1 - pT) * 1) * 100;
	branches.push({
		action: "T",
		actionLabel: formatBetOptionLabel("T"),
		winCoverProbPct: Number((pT * 100).toFixed(1)),
		expectedValuePct: Number(evTie.toFixed(2)),
		worstCaseImpactPct: -100,
		lookaheadScore: Number(clamp(evTie * .4 + (pT - .1127) * 260 - 6, -45, 25).toFixed(1)),
		note: `Empate Seco (${(pT * 100).toFixed(1)}% real): alta variância, paga 4× a 88×`
	});
	branches.push({
		action: "NONE",
		actionLabel: "AGUARDAR (PROTEGER BANCA)",
		winCoverProbPct: 0,
		expectedValuePct: 0,
		worstCaseImpactPct: 0,
		lookaheadScore: blockedBySixRule ? 35 : tiePaused ? 16 : 0,
		note: blockedBySixRule ? "Bloqueio Surf 6+ ativo: melhor jogada é não entrar." : tiePaused ? "Pausa pós-Empate: aguardar confirmação do fluxo." : "Risco zero — preserva banca até cenário com vantagem clara."
	});
	return branches.sort((a, b) => b.lookaheadScore - a.lookaheadScore);
}
function evaluateCurrentConsensus(rounds, strategyWeights, options) {
	const corteMinimoPct = options?.corteMinimoPct ?? 58;
	const maxGale = options?.maxGale ?? 1;
	const tieProtectionPct = options?.tieProtectionPct ?? 10;
	const damping = clamp(options?.calibrationDampingFactor ?? 1, .55, 1);
	const galeAdvice = maxGale === 0 ? "Tiro Seco (G0)" : maxGale === 1 ? "Tiro Seco (G0) · Máx G1" : "G0 · Máx G1/G2";
	const context = { persistentMemory: options?.persistentMemory ?? null };
	const signals = BACBO_STRATEGIES.map((s) => s.evaluate(rounds, context));
	const regimeInfo = detectMarketRegime(rounds);
	const tieInfo = computeTiePressure(rounds);
	const surf = analyzeStreaks(rounds).surf;
	const seqInsight = buildNumberColorSequenceInsight(rounds, options?.persistentMemory);
	const n = rounds.length;
	const sampleSufficient = n >= 12;
	const uncertaintyPct = Math.round(clamp(1.96 * Math.sqrt(.25 / Math.max(4, n)) * 100, 3, 24));
	const priorK = 48;
	const pObsCount = rounds.filter((r) => r.outcome === "P").length;
	const bObsCount = rounds.filter((r) => r.outcome === "B").length;
	const tObsCount = rounds.filter((r) => r.outcome === "T").length;
	let baseP = (THEORETICAL_PLAYER_RATE_PCT / 100 * priorK + pObsCount) / (priorK + n) * 100;
	let baseB = (THEORETICAL_BANKER_RATE_PCT / 100 * priorK + bObsCount) / (priorK + n) * 100;
	let baseT = (THEORETICAL_TIE_RATE_PCT / 100 * priorK + tObsCount) / (priorK + n) * 100;
	if (n < 3) return {
		signals,
		finalSuggestion: "NONE",
		recommendedBet: "NONE",
		recommendedLabel: "AGUARDAR",
		tieHedgeActive: false,
		stakeSplitLabel: "Aguardar",
		confidencePct: 0,
		realisticProbPct: 0,
		uncertaintyPct,
		sampleSufficient: false,
		corteMinimoPct,
		blockedReason: null,
		flipHandAlert: null,
		galeAdvice,
		dualBetRisk: null,
		chessScenarios: evaluateChessScenarios({
			P: THEORETICAL_PLAYER_RATE_PCT,
			B: THEORETICAL_BANKER_RATE_PCT,
			T: THEORETICAL_TIE_RATE_PCT
		}, 0, null, false, false, 0, tieProtectionPct, 0, "P"),
		numberColorSequenceInsight: seqInsight,
		marketRegime: regimeInfo.regime,
		marketRegimeLabel: regimeInfo.label,
		reasons: [`Amostra insuficiente (${n}/3 jogadas mínimas · mínimo 12 para confiança estatística).`],
		activeCount: 0,
		agreeingCount: 0,
		agreeingNames: [],
		statusLabel: "DADOS INSUFICIENTES"
	};
	const activeSignals = signals.filter((s) => s.active && s.suggestion !== "NONE");
	const votes = {
		P: [],
		B: [],
		T: []
	};
	const weightedScores = {
		P: 0,
		B: 0,
		T: 0
	};
	for (const sig of activeSignals) {
		if (sig.suggestion === "NONE") continue;
		votes[sig.suggestion].push(sig);
		let w = strategyWeights?.get(sig.strategyId) ?? 1;
		if (regimeInfo.regime === "SURF_TENDENCIA" && sig.strategyId === "surf_mesma_cor") w *= 1.3;
		else if (regimeInfo.regime === "ALTERNANCIA" && sig.strategyId === "alternation_pingpong") w *= 1.2;
		else if (regimeInfo.regime === "BLOCOS_REPETICAO" && (sig.strategyId === "sniper_2x2x2" || sig.strategyId === "repetition_2_1")) w *= 1.2;
		weightedScores[sig.suggestion] += sig.confidenceScore * w;
	}
	const rankedPB = ["P", "B"].sort((a, b) => weightedScores[b] - weightedScores[a] || votes[b].length - votes[a].length);
	const topPB = rankedPB[0];
	const otherPB = rankedPB[1];
	const scoreDiffPB = weightedScores[topPB] - weightedScores[otherPB];
	const pbShift = clamp(scoreDiffPB * 2.2 * damping, 0, n >= 30 ? 7.5 : n >= 12 ? 4.5 : 2);
	if (topPB === "P") {
		baseP += pbShift;
		baseB -= pbShift * .9;
		baseT -= pbShift * .1;
	} else if (scoreDiffPB > .1) {
		baseB += pbShift;
		baseP -= pbShift * .9;
		baseT -= pbShift * .1;
	}
	const tieShift = clamp((tieInfo.pressure - .25) * 7.5 * damping, -1.5, 5.5);
	baseT = clamp(baseT + tieShift, 7.5, 22);
	const pbNorm = 100 - baseT;
	const pbRawSum = baseP + baseB;
	baseP = baseP / Math.max(1, pbRawSum) * pbNorm;
	baseB = baseB / Math.max(1, pbRawSum) * pbNorm;
	const scenarios = evaluateChessScenarios({
		P: baseP,
		B: baseB,
		T: baseT
	}, surf.length, surf.side, surf.blockedBySixRule, surf.tiePaused, tieInfo.pressure, tieProtectionPct, scoreDiffPB, topPB);
	if (surf.blockedBySixRule) return {
		signals,
		finalSuggestion: "NONE",
		recommendedBet: "NONE",
		recommendedLabel: "BLOQUEADO (SURF 6+)",
		tieHedgeActive: false,
		stakeSplitLabel: "Entrada proibida",
		confidencePct: 0,
		realisticProbPct: 0,
		uncertaintyPct,
		sampleSufficient,
		corteMinimoPct,
		blockedReason: surf.summary,
		flipHandAlert: null,
		galeAdvice,
		dualBetRisk: null,
		chessScenarios: scenarios,
		numberColorSequenceInsight: seqInsight,
		marketRegime: regimeInfo.regime,
		marketRegimeLabel: regimeInfo.label,
		reasons: [surf.summary],
		activeCount: 0,
		agreeingCount: 0,
		agreeingNames: [],
		statusLabel: "BLOQUEADO (SURF 6+)"
	};
	const earlyLabel = !sampleSufficient ? "DADOS INSUFICIENTES" : "PADRÃO IDENTIFICADO";
	const strongValidatedOos = n >= 30 && (options?.validatedOosSample ?? 0) >= 12 && (options?.validatedOosHitRatePct ?? 0) >= 68;
	const computeHonestProbPct = (bet) => {
		if (bet === "NONE") return 0;
		if (bet === "T") return Number(clamp(baseT, 8, 22).toFixed(1));
		if (bet === "P") return Number(clamp(baseP, 38, strongValidatedOos ? 72 : n >= 12 ? 59 : 48.5).toFixed(1));
		if (bet === "B") return Number(clamp(baseB, 38, strongValidatedOos ? 72 : n >= 12 ? 59 : 48.5).toFixed(1));
		if (bet === "PT") {
			const cap = strongValidatedOos ? 74 : n >= 12 ? 66 : 59.5;
			return Number(clamp(baseP + baseT, 48, cap).toFixed(1));
		}
		const cap = strongValidatedOos ? 74 : n >= 12 ? 66 : 59.5;
		return Number(clamp(baseB + baseT, 48, cap).toFixed(1));
	};
	const finalizeRecommendation = (primary, reasons, winners, rawConvergence, statusLabel, blockedReason = null) => {
		const roundedConf = Math.round(clamp(rawConvergence, 0, 88));
		if (primary !== "NONE" && primary !== "T" && surf.tiePaused && roundedConf < 76) return {
			signals,
			finalSuggestion: "NONE",
			recommendedBet: "NONE",
			recommendedLabel: formatBetOptionLabel("NONE"),
			tieHedgeActive: false,
			stakeSplitLabel: "Pausar 1 jogada (Empate no Surf)",
			confidencePct: Math.min(roundedConf, corteMinimoPct - 2),
			realisticProbPct: 0,
			uncertaintyPct,
			sampleSufficient,
			corteMinimoPct,
			blockedReason: surf.summary,
			flipHandAlert: null,
			galeAdvice,
			dualBetRisk: null,
			chessScenarios: scenarios,
			numberColorSequenceInsight: seqInsight,
			marketRegime: regimeInfo.regime,
			marketRegimeLabel: regimeInfo.label,
			reasons: [surf.summary, ...reasons],
			activeCount: activeSignals.length,
			agreeingCount: 0,
			agreeingNames: [],
			statusLabel: "CORTE ABAIXO DO MÍNIMO"
		};
		if (primary !== "NONE" && roundedConf < corteMinimoPct) {
			const cutMsg = `Convergência estrutural de ${roundedConf}% abaixo do corte mínimo de ${corteMinimoPct}%. Aguardar sinal mais claro.`;
			return {
				signals,
				finalSuggestion: "NONE",
				recommendedBet: "NONE",
				recommendedLabel: formatBetOptionLabel("NONE"),
				tieHedgeActive: false,
				stakeSplitLabel: `Abaixo de ${corteMinimoPct}%`,
				confidencePct: roundedConf,
				realisticProbPct: 0,
				uncertaintyPct,
				sampleSufficient,
				corteMinimoPct,
				blockedReason: cutMsg,
				flipHandAlert: null,
				galeAdvice,
				dualBetRisk: null,
				chessScenarios: scenarios,
				numberColorSequenceInsight: seqInsight,
				marketRegime: regimeInfo.regime,
				marketRegimeLabel: regimeInfo.label,
				reasons: [cutMsg, ...reasons],
				activeCount: activeSignals.length,
				agreeingCount: 0,
				agreeingNames: [],
				statusLabel: "CORTE ABAIXO DO MÍNIMO"
			};
		}
		if (primary === "NONE") return {
			signals,
			finalSuggestion: "NONE",
			recommendedBet: "NONE",
			recommendedLabel: formatBetOptionLabel("NONE"),
			tieHedgeActive: false,
			stakeSplitLabel: "Aguardar melhor leitura",
			confidencePct: Math.round(clamp(rawConvergence, 0, Math.max(48, corteMinimoPct - 1))),
			realisticProbPct: 0,
			uncertaintyPct,
			sampleSufficient,
			corteMinimoPct,
			blockedReason,
			flipHandAlert: null,
			galeAdvice,
			dualBetRisk: null,
			chessScenarios: scenarios,
			numberColorSequenceInsight: seqInsight,
			marketRegime: regimeInfo.regime,
			marketRegimeLabel: regimeInfo.label,
			reasons,
			activeCount: activeSignals.length,
			agreeingCount: 0,
			agreeingNames: [],
			statusLabel
		};
		let flipHandAlert = null;
		if (options?.previousSuggestedSide && (options.previousSuggestedSide === "P" || options.previousSuggestedSide === "B") && (primary === "P" || primary === "B") && options.previousSuggestedSide !== primary) flipHandAlert = `Virar a mão: leitura inverteu de ${sideNamePt(options.previousSuggestedSide)} para ${sideNamePt(primary)} (convergência ${roundedConf}%)`;
		if (primary === "T") {
			const honestTieProb = computeHonestProbPct("T");
			return {
				signals,
				finalSuggestion: "T",
				recommendedBet: "T",
				recommendedLabel: formatBetOptionLabel("T"),
				tieHedgeActive: false,
				stakeSplitLabel: "Entrada Seca no Amarelo (Empate)",
				confidencePct: Math.round(clamp(rawConvergence, corteMinimoPct, 76)),
				realisticProbPct: honestTieProb,
				uncertaintyPct,
				sampleSufficient,
				corteMinimoPct,
				blockedReason: null,
				flipHandAlert,
				galeAdvice,
				dualBetRisk: null,
				chessScenarios: scenarios,
				numberColorSequenceInsight: seqInsight,
				marketRegime: regimeInfo.regime,
				marketRegimeLabel: regimeInfo.label,
				reasons: [...reasons, `Probabilidade realista de Empate: ${honestTieProb.toFixed(1)}% ± ${uncertaintyPct}% (alta variância, multiplicador 4× a 88×).`],
				activeCount: activeSignals.length,
				agreeingCount: winners.length,
				agreeingNames: winners.map((w) => w.strategyName),
				statusLabel
			};
		}
		const hasOppositeColorNumberAlert = winners.some((w) => w.strategyId === "opposite_color_equal_numbers");
		const singleProb = primary === "P" ? baseP : baseB;
		const dualBetCandidate = primary === "P" ? "PT" : "BT";
		const singleBranch = scenarios.find((b) => b.action === primary);
		const dualBranch = scenarios.find((b) => b.action === dualBetCandidate);
		const chessPrefersDual = Boolean(dualBranch && singleBranch && dualBranch.lookaheadScore >= singleBranch.lookaheadScore);
		const shouldHedgeTie = tieInfo.pressure >= .24 || tieInfo.roundsSinceLastTie >= 8 || tieInfo.tiesLast10 >= 1 || votes.T.length > 0 || hasOppositeColorNumberAlert || chessPrefersDual && singleProb < 51.5;
		const recommendedBet = shouldHedgeTie ? dualBetCandidate : primary;
		const realisticProbPct = computeHonestProbPct(recommendedBet);
		const dualBetRisk = shouldHedgeTie ? buildDualBetRiskSummary(primary, primary === "P" ? baseP : baseB, baseT, tieProtectionPct) : null;
		const finalReasons = [...reasons];
		if (!sampleSufficient) finalReasons.push(`Aviso estatístico: apenas ${n} jogadas na mesa (mínimo 12 para leitura estável); probabilidade ancorada no padrão teórico dos dados.`);
		if (shouldHedgeTie && dualBetRisk) finalReasons.push(`Aposta Dupla recomendada (${dualBetRisk.primaryLabel}): probabilidade combinada realista ${realisticProbPct.toFixed(1)}% (±${uncertaintyPct}%). ${tieInfo.reason ? `Gatilho Empate: ${tieInfo.reason}.` : "Protege 90% da cor + 4× a 88× em caso de Empate."}`);
		return {
			signals,
			finalSuggestion: primary,
			recommendedBet,
			recommendedLabel: formatBetOptionLabel(recommendedBet),
			tieHedgeActive: shouldHedgeTie,
			stakeSplitLabel: shouldHedgeTie ? `Dupla: Cor ${sideNamePt(primary)} + ${tieProtectionPct}% Empate` : `Cor ${sideNamePt(primary)} (${realisticProbPct.toFixed(1)}% est.)`,
			confidencePct: roundedConf,
			realisticProbPct,
			uncertaintyPct,
			sampleSufficient,
			corteMinimoPct,
			blockedReason: null,
			flipHandAlert,
			galeAdvice,
			dualBetRisk,
			chessScenarios: scenarios,
			numberColorSequenceInsight: seqInsight,
			marketRegime: regimeInfo.regime,
			marketRegimeLabel: regimeInfo.label,
			reasons: finalReasons,
			activeCount: activeSignals.length,
			agreeingCount: winners.length,
			agreeingNames: winners.map((w) => w.strategyName),
			statusLabel
		};
	};
	if (votes.T.length >= 1 && tieInfo.pressure >= .68 && scoreDiffPB < .55) return finalizeRecommendation("T", votes.T.map((w) => w.reason), votes.T, 58 + tieInfo.pressure * 16, earlyLabel);
	if (votes[topPB].length >= 1 && scoreDiffPB >= .3) {
		const winners = votes[topPB];
		const convergence = winners.reduce((acc, s) => acc + s.confidenceScore, 0) / Math.max(1, winners.length) * 74 + Math.min(16, scoreDiffPB * 11) + Math.min(8, winners.length * 2.2);
		return finalizeRecommendation(topPB, winners.slice(0, 4).map((w) => w.reason), winners, convergence, earlyLabel);
	}
	if (votes.P.length >= 2 && votes.B.length >= 2 && scoreDiffPB < .3) return finalizeRecommendation("NONE", [`Sinais divididos (${votes.P.length} Azul vs ${votes.B.length} Vermelho · diferença ${scoreDiffPB.toFixed(2)}). Aguardar convergência.`], [], 36, "SINAIS CONTRADITÓRIOS", "Quadro dividido entre Azul e Vermelho.");
	const recent = rounds.slice(-12);
	const pCount = recent.filter((r) => r.outcome === "P").length;
	const bCount = recent.filter((r) => r.outcome === "B").length;
	const pbSum = pCount + bCount;
	const minEdge = pbSum <= 5 ? 2 : 3;
	if (Math.abs(pCount - bCount) >= minEdge) {
		const pick = pCount > bCount ? "P" : "B";
		const baseSignal = votes[pick].length > 0 ? votes[pick] : [{
			strategyId: "recent_balance",
			strategyName: "Tendência Empírica Recente",
			active: true,
			suggestion: pick,
			reason: `Tendência recente: ${sideNamePt(pick)} venceu ${Math.max(pCount, bCount)} de ${pbSum} decisões`,
			patternTag: "Tendência",
			confidenceScore: .56
		}];
		return finalizeRecommendation(pick, baseSignal.map((w) => w.reason), baseSignal, 54 + Math.abs(pCount - bCount) * 3, earlyLabel);
	}
	return finalizeRecommendation("NONE", [`Equilíbrio entre Azul (${pCount}) e Vermelho (${bCount}) nas últimas ${recent.length} jogadas.`], [], 32, activeSignals.length >= 2 ? "SINAIS CONTRADITÓRIOS" : "DADOS INSUFICIENTES");
}
function runStrategyEngine(rounds, options) {
	return runStrategyEngineDetailed(rounds, options).report;
}
function runStrategyEngineDetailed(rounds, options) {
	const perfMap = /* @__PURE__ */ new Map();
	for (const s of BACBO_STRATEGIES) {
		const memHist = options?.persistentMemory?.strategyHistory?.[s.id];
		const priorTotal = (memHist?.hits ?? 0) + (memHist?.misses ?? 0);
		const scale = priorTotal > 12 ? 12 / priorTotal : 1;
		const priorHits = (memHist?.hits ?? 0) * scale;
		const priorMisses = (memHist?.misses ?? 0) * scale;
		const initRate = (priorHits + 1.35) / (priorHits + priorMisses + 3);
		perfMap.set(s.id, {
			hits: 0,
			misses: 0,
			priorHits,
			priorMisses,
			recent50Results: [],
			recent25Results: [],
			seqWinMap: /* @__PURE__ */ new Map(),
			adaptiveWeight: Number(clamp(.35 + (initRate - .42) * 3, .4, 2).toFixed(2))
		});
	}
	let predSum = 0;
	let actualHitSum = 0;
	let liveEvalCnt = 0;
	for (const r of rounds) if (r.source !== "import" && r.predictionBefore) {
		const b = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? "NONE";
		if (b !== "NONE") {
			const p = (r.predictionBefore.realisticProbPct ?? r.predictionBefore.confidencePct ?? 50) / 100;
			const hit = didBetOptionHit(b, r.outcome) ? 1 : 0;
			predSum += p;
			actualHitSum += hit;
			liveEvalCnt++;
		}
	}
	let calibrationDampingFactor = 1;
	if (liveEvalCnt >= 5) {
		const gap = predSum / liveEvalCnt - actualHitSum / liveEvalCnt;
		if (gap > .04) calibrationDampingFactor = Number(clamp(1 - gap * 1.4, .55, 1).toFixed(2));
	}
	const currentWeights = () => {
		const map = /* @__PURE__ */ new Map();
		for (const [id, entry] of perfMap.entries()) map.set(id, entry.adaptiveWeight);
		return map;
	};
	const n = rounds.length;
	const roundEvaluations = new Array(n);
	const startIdx = Math.max(0, n - 120);
	let prevSuggested = null;
	for (let i = startIdx; i < n; i++) {
		const windowStart = Math.max(0, i - 90);
		const prefix = rounds.slice(windowStart, i);
		const consensus = evaluateCurrentConsensus(prefix, currentWeights(), {
			...options,
			calibrationDampingFactor,
			previousSuggestedSide: prevSuggested
		});
		roundEvaluations[i] = consensus;
		if (consensus.finalSuggestion === "P" || consensus.finalSuggestion === "B") prevSuggested = consensus.finalSuggestion;
		if (prefix.length < 3) continue;
		const actual = rounds[i].outcome;
		const seqKey = prefix.slice(-Math.min(3, prefix.length)).map((r) => r.outcome).join("-");
		for (const sig of consensus.signals) {
			if (!sig.active || sig.suggestion === "NONE") continue;
			const entry = perfMap.get(sig.strategyId);
			const isHit = sig.suggestion === actual;
			if (isHit) entry.hits++;
			else entry.misses++;
			entry.recent50Results.push(isHit);
			if (entry.recent50Results.length > 50) entry.recent50Results.shift();
			entry.recent25Results.push(isHit);
			if (entry.recent25Results.length > 25) entry.recent25Results.shift();
			const seqEntry = entry.seqWinMap.get(seqKey) ?? {
				wins: 0,
				losses: 0
			};
			if (isHit) seqEntry.wins++;
			else seqEntry.losses++;
			entry.seqWinMap.set(seqKey, seqEntry);
			const totalEff = entry.hits + entry.misses + entry.priorHits + entry.priorMisses;
			const bayesianRate = (entry.hits + entry.priorHits + 1.35) / (totalEff + 3);
			const r25Hits = entry.recent25Results.filter(Boolean).length;
			const recentRate = entry.recent25Results.length >= 4 ? r25Hits / entry.recent25Results.length : bayesianRate;
			const blended = bayesianRate * .45 + recentRate * .55;
			entry.adaptiveWeight = Number(clamp(.35 + (blended - .42) * 3, .25, 2.2).toFixed(2));
		}
	}
	let oosSample = 0;
	let oosHits = 0;
	const oosStart = Math.max(startIdx, Math.floor(n * .7));
	for (let i = oosStart; i < n; i++) {
		const ev = roundEvaluations[i];
		if (ev && ev.recommendedBet !== "NONE") {
			oosSample++;
			if (didBetOptionHit(ev.recommendedBet, rounds[i].outcome)) oosHits++;
		}
	}
	const oosRatePct = oosSample > 0 ? oosHits / oosSample * 100 : 0;
	const finalWeights = currentWeights();
	const current = evaluateCurrentConsensus(rounds.slice(Math.max(0, n - 180)), finalWeights, {
		...options,
		calibrationDampingFactor,
		validatedOosSample: oosSample,
		validatedOosHitRatePct: oosRatePct,
		previousSuggestedSide: prevSuggested
	});
	const currentSigMap = new Map(current.signals.map((s) => [s.strategyId, s]));
	const strategies = BACBO_STRATEGIES.map((s) => {
		const entry = perfMap.get(s.id);
		const total = entry.hits + entry.misses;
		const rate = total > 0 ? entry.hits / total * 100 : 0;
		const last50Hits = entry.recent50Results.filter(Boolean).length;
		const last50Samples = entry.recent50Results.length;
		const last50Rate = last50Samples > 0 ? last50Hits / last50Samples * 100 : 0;
		const r25Hits = entry.recent25Results.filter(Boolean).length;
		const r25Samples = entry.recent25Results.length;
		const r25Rate = r25Samples > 0 ? r25Hits / r25Samples * 100 : 0;
		const seqEntries = Array.from(entry.seqWinMap.entries()).map(([seq, counts]) => ({
			seq,
			total: counts.wins + counts.losses,
			rate: counts.wins / Math.max(1, counts.wins + counts.losses),
			wins: counts.wins,
			losses: counts.losses
		}));
		const bestSequences = seqEntries.filter((x) => x.total >= 2 && x.wins > x.losses).sort((a, b) => b.rate - a.rate || b.total - a.total).slice(0, 3).map((x) => `${x.seq} (${x.wins}/${x.total})`);
		const worstSequences = seqEntries.filter((x) => x.total >= 2 && x.losses > x.wins).sort((a, b) => a.rate - b.rate || b.total - a.total).slice(0, 3).map((x) => `${x.seq} (${x.wins}/${x.total})`);
		return {
			id: s.id,
			name: s.name,
			description: s.description,
			activationConditions: s.activationConditions,
			suggestionsCount: total,
			hits: entry.hits,
			misses: entry.misses,
			hitRatePct: rate,
			last50HitRatePct: last50Rate,
			last50Samples,
			recent25HitRatePct: r25Rate,
			recent25Samples: r25Samples,
			adaptiveWeight: entry.adaptiveWeight,
			bestSequences,
			worstSequences,
			currentSignal: currentSigMap.get(s.id) ?? makeInactive(s.id, s.name, "Inativa")
		};
	});
	const qualifiedBest = [...strategies].filter((s) => s.suggestionsCount >= 4).sort((a, b) => b.adaptiveWeight - a.adaptiveWeight || b.hitRatePct - a.hitRatePct || b.suggestionsCount - a.suggestionsCount)[0];
	return {
		report: {
			strategies,
			finalSuggestion: current.finalSuggestion,
			recommendedBet: current.recommendedBet,
			recommendedLabel: current.recommendedLabel,
			tieHedgeActive: current.tieHedgeActive,
			stakeSplitLabel: current.stakeSplitLabel,
			confidencePct: current.confidencePct,
			realisticProbPct: current.realisticProbPct,
			uncertaintyPct: current.uncertaintyPct,
			sampleSufficient: current.sampleSufficient,
			corteMinimoPct: current.corteMinimoPct,
			blockedReason: current.blockedReason,
			flipHandAlert: current.flipHandAlert,
			galeAdvice: current.galeAdvice,
			dualBetRisk: current.dualBetRisk,
			chessScenarios: current.chessScenarios,
			numberColorSequenceInsight: current.numberColorSequenceInsight,
			marketRegime: current.marketRegime,
			marketRegimeLabel: current.marketRegimeLabel,
			reasons: current.reasons,
			activeCount: current.activeCount,
			agreeingCount: current.agreeingCount,
			totalStrategies: BACBO_STRATEGIES.length,
			agreeingNames: current.agreeingNames,
			bestStrategyName: qualifiedBest ? qualifiedBest.name : null,
			statusLabel: current.statusLabel
		},
		roundEvaluations,
		calibrationDampingFactor
	};
}
// src/modules/bacbo/learningEngine.ts
function evaluateRange(rounds, startIdx, endIdx, roundEvaluations) {
	let hits = 0;
	let misses = 0;
	for (let i = Math.max(8, startIdx); i < endIdx; i++) {
		const r = rounds[i];
		let bet = "NONE";
		if (r.predictionBefore) bet = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? "NONE";
		else if (roundEvaluations) bet = roundEvaluations[i]?.recommendedBet ?? "NONE";
		else bet = evaluateCurrentConsensus(rounds.slice(Math.max(0, i - 90), i)).recommendedBet;
		if (bet === "NONE") continue;
		if (didBetOptionHit(bet, r.outcome)) hits++;
		else misses++;
	}
	const total = hits + misses;
	return {
		suggestionsCount: total,
		hits,
		misses,
		hitRatePct: total > 0 ? hits / total * 100 : 0
	};
}
function classifyFailureCause(bet, actual, assignedProbPct, surfStatus) {
	if (actual === "T" && (bet === "P" || bet === "B")) return "Empate (Tie) inesperado em entrada seca sem proteção";
	if (surfStatus === "SURF_ATIVO" || surfStatus === "INICIO_SURF") return "Quebra súbita de Surf / inversão de fluxo";
	if (surfStatus === "RISCO_QUEBRA") return "Continuação da sequência contra sinal de quebra";
	if (assignedProbPct >= 62) return "Sobreconfiança em padrão sem validação longa";
	return "Variância aleatória independente dos dados (2d6)";
}
function runLearningEngine(rounds, strategyReport, roundEvaluations, calibrationDampingFactor = 1) {
	const n = rounds.length;
	const fullEval = evaluateRange(rounds, 0, n, roundEvaluations);
	const validResults = [];
	for (let i = 8; i < n; i++) {
		const r = rounds[i];
		let bet = "NONE";
		if (r.predictionBefore) bet = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? "NONE";
		else if (roundEvaluations) bet = roundEvaluations[i]?.recommendedBet ?? "NONE";
		else bet = evaluateCurrentConsensus(rounds.slice(Math.max(0, i - 90), i)).recommendedBet;
		if (bet === "NONE") continue;
		validResults.push(didBetOptionHit(bet, r.outcome));
	}
	const last50 = validResults.slice(-50);
	const rolling50Hits = last50.filter(Boolean).length;
	const rolling50HitRatePct = last50.length > 0 ? rolling50Hits / last50.length * 100 : 0;
	const auditEntries = [];
	const failureCounts = /* @__PURE__ */ new Map();
	for (let i = 0; i < n; i++) {
		const r = rounds[i];
		if (r.source === "import" || !r.predictionBefore) continue;
		const bet = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? "NONE";
		if (bet === "NONE") continue;
		const assignedProbPct = Number((r.predictionBefore.realisticProbPct ?? r.predictionBefore.confidencePct ?? 50).toFixed(1));
		const hit = didBetOptionHit(bet, r.outcome);
		const p = Math.max(.01, Math.min(.99, assignedProbPct / 100));
		const brierError = Number(Math.pow(p - (hit ? 1 : 0), 2).toFixed(4));
		const failureCause = hit ? null : classifyFailureCause(bet, r.outcome, assignedProbPct, r.predictionBefore.surfStatus);
		if (failureCause) failureCounts.set(failureCause, (failureCounts.get(failureCause) ?? 0) + 1);
		auditEntries.push({
			roundNumber: r.roundNumber,
			predictedBet: bet,
			predictedLabel: formatBetOptionShort(bet),
			assignedProbPct,
			actualOutcome: r.outcome,
			actualWinningTotal: r.winningTotal,
			hit,
			brierError,
			failureCause
		});
	}
	const brierScore = auditEntries.length > 0 ? Number((auditEntries.reduce((acc, e) => acc + e.brierError, 0) / auditEntries.length).toFixed(4)) : null;
	const calibrationBuckets = [
		{
			band: "< 50%",
			min: 0,
			max: 49.999
		},
		{
			band: "50% - 59%",
			min: 50,
			max: 59.999
		},
		{
			band: "60% - 69%",
			min: 60,
			max: 69.999
		},
		{
			band: "70%+",
			min: 70,
			max: 100
		}
	].map((b) => {
		const items = auditEntries.filter((e) => e.assignedProbPct >= b.min && e.assignedProbPct <= b.max);
		if (items.length === 0) return {
			band: b.band,
			samples: 0,
			predictedAvgPct: 0,
			actualHitRatePct: 0,
			calibrationGapPct: 0
		};
		const predAvg = items.reduce((acc, x) => acc + x.assignedProbPct, 0) / items.length;
		const hitAvg = items.filter((x) => x.hit).length / items.length * 100;
		return {
			band: b.band,
			samples: items.length,
			predictedAvgPct: Number(predAvg.toFixed(1)),
			actualHitRatePct: Number(hitAvg.toFixed(1)),
			calibrationGapPct: Number((hitAvg - predAvg).toFixed(1))
		};
	});
	const topFailureCauses = Array.from(failureCounts.entries()).map(([cause, count]) => ({
		cause,
		count
	})).sort((a, b) => b.count - a.count).slice(0, 4);
	const periods = [
		100,
		500,
		1e3
	].map((w) => {
		const res = evaluateRange(rounds, Math.max(0, n - w), n, roundEvaluations);
		return {
			label: `Últimas ${w} rodadas`,
			roundsCount: Math.min(n, w),
			...res
		};
	});
	const splitIdx = Math.floor(n * .7);
	const outOfSample = n >= 20 ? evaluateRange(rounds, splitIdx, n, roundEvaluations) : {
		suggestionsCount: 0,
		hits: 0,
		misses: 0,
		hitRatePct: 0
	};
	const degradingStrategies = strategyReport.strategies.filter((s) => s.suggestionsCount >= 10 && s.last50Samples >= 6 && s.last50HitRatePct < s.hitRatePct - 8).map((s) => s.name);
	const topValidatedStrategies = strategyReport.strategies.filter((s) => s.suggestionsCount >= 6 && s.hitRatePct >= 46).sort((a, b) => b.adaptiveWeight - a.adaptiveWeight || b.hitRatePct - a.hitRatePct).slice(0, 3).map((s) => s.name);
	const dynamicModels = [];
	if (n >= 24) {
		const trainRounds = rounds.slice(0, splitIdx);
		const valRounds = rounds.slice(splitIdx);
		const trainCounts = /* @__PURE__ */ new Map();
		for (let i = 0; i <= trainRounds.length - 3; i++) {
			const key = `${trainRounds[i].outcome}-${trainRounds[i + 1].outcome}`;
			const next = trainRounds[i + 2].outcome;
			const entry = trainCounts.get(key) ?? {
				P: 0,
				B: 0,
				T: 0
			};
			entry[next]++;
			trainCounts.set(key, entry);
		}
		for (const [pattern, counts] of trainCounts.entries()) {
			const totalTrain = counts.P + counts.B + counts.T;
			if (totalTrain < 4) continue;
			const bestNext = counts.P >= counts.B && counts.P >= counts.T ? "P" : counts.B >= counts.T ? "B" : "T";
			const trainRate = counts[bestNext] / totalTrain * 100;
			let valSupport = 0;
			let valHits = 0;
			for (let j = 0; j <= valRounds.length - 3; j++) if (`${valRounds[j].outcome}-${valRounds[j + 1].outcome}` === pattern) {
				valSupport++;
				if (valRounds[j + 2].outcome === bestNext) valHits++;
			}
			const valRate = valSupport > 0 ? valHits / valSupport * 100 : 0;
			dynamicModels.push({
				id: `dyn_${pattern}_${bestNext}`,
				pattern,
				predictedNext: bestNext,
				trainSupport: totalTrain,
				trainHitRatePct: trainRate,
				validationSupport: valSupport,
				validationHitRatePct: valRate,
				beatsBaseline: valSupport >= 3 && valRate >= 48
			});
		}
	}
	dynamicModels.sort((a, b) => b.validationHitRatePct - a.validationHitRatePct || b.validationSupport - a.validationSupport);
	let overfitWarning = null;
	if (n < 20) overfitWarning = "Amostra abaixo de 20 rodadas: validação fora da amostra ainda insuficiente.";
	else if (calibrationDampingFactor < .92) overfitWarning = `Autocorreção ativa (fator ${calibrationDampingFactor.toFixed(2)}): as probabilidades previstas foram ajustadas para baixo após erros reais recentes.`;
	else if (outOfSample.suggestionsCount >= 5 && fullEval.hitRatePct - outOfSample.hitRatePct > 12) overfitWarning = "Diferença elevada entre histórico de treino e validação recente; pesos adaptativos ajustados.";
	return {
		rolling50HitRatePct,
		rolling50Samples: last50.length,
		overallHitRatePct: fullEval.hitRatePct,
		overallSamples: fullEval.suggestionsCount,
		brierScore,
		calibrationDampingFactor,
		calibrationBuckets,
		recentAuditLog: auditEntries.slice(-12).reverse(),
		topFailureCauses,
		periods,
		degradingStrategies,
		topValidatedStrategies,
		dynamicModels: dynamicModels.slice(0, 6),
		outOfSampleHitRatePct: outOfSample.hitRatePct,
		outOfSampleSamples: outOfSample.suggestionsCount,
		overfitWarning
	};
}
function computeCalibratedProbabilities(rounds, strategyReport, previousProbs) {
	const reference = {
		player: Number(THEORETICAL_PLAYER_RATE_PCT.toFixed(1)),
		tie: Number(THEORETICAL_TIE_RATE_PCT.toFixed(1)),
		banker: Number(THEORETICAL_BANKER_RATE_PCT.toFixed(1))
	};
	const n = rounds.length;
	if (n === 0) return {
		reference,
		observed: {
			player: 0,
			tie: 0,
			banker: 0
		},
		modelEstimate: {
			player: 0,
			tie: 0,
			banker: 0
		},
		uncertaintyMarginPct: 24,
		statisticalConfidence: "DADOS INSUFICIENTES",
		sampleQualityNote: "Sessão zerada (0.0%). Carregue um print da mesa ou registe as jogadas."
	};
	const pCount = rounds.filter((r) => r.outcome === "P").length;
	const tCount = rounds.filter((r) => r.outcome === "T").length;
	const bCount = rounds.filter((r) => r.outcome === "B").length;
	const observed = {
		player: Number((pCount / n * 100).toFixed(1)),
		tie: Number((tCount / n * 100).toFixed(1)),
		banker: Number((bCount / n * 100).toFixed(1))
	};
	const recent = rounds.slice(-30);
	const rP = recent.filter((r) => r.outcome === "P").length;
	const rT = recent.filter((r) => r.outcome === "T").length;
	const rB = recent.filter((r) => r.outcome === "B").length;
	const priorStrength = 48;
	const alphaP = THEORETICAL_PLAYER_RATE_PCT / 100 * priorStrength;
	const alphaT = THEORETICAL_TIE_RATE_PCT / 100 * priorStrength;
	const alphaB = THEORETICAL_BANKER_RATE_PCT / 100 * priorStrength;
	let estP = (alphaP + pCount * .45 + rP * .55) / (priorStrength + n * .45 + recent.length * .55) * 100;
	let estT = (alphaT + tCount * .45 + rT * .55) / (priorStrength + n * .45 + recent.length * .55) * 100;
	let estB = (alphaB + bCount * .45 + rB * .55) / (priorStrength + n * .45 + recent.length * .55) * 100;
	if (n >= 12 && strategyReport.finalSuggestion !== "NONE" && strategyReport.agreeingCount >= 1) {
		const boost = Math.min(3.5, strategyReport.agreeingCount * .75);
		if (strategyReport.finalSuggestion === "P") {
			estP += boost;
			estB -= boost * .85;
			estT -= boost * .15;
		} else if (strategyReport.finalSuggestion === "B") {
			estB += boost;
			estP -= boost * .85;
			estT -= boost * .15;
		} else {
			estT += boost * .7;
			estP -= boost * .35;
			estB -= boost * .35;
		}
	}
	if (previousProbs && n >= 12) {
		if (Math.max(Math.abs(estP - previousProbs.player), Math.abs(estB - previousProbs.banker), Math.abs(estT - previousProbs.tie)) <= 5) {
			estP = previousProbs.player * .65 + estP * .35;
			estT = previousProbs.tie * .65 + estT * .35;
			estB = previousProbs.banker * .65 + estB * .35;
		}
	}
	const sum = estP + estT + estB;
	const pRound = Number((estP / sum * 100).toFixed(1));
	const tRound = Number((estT / sum * 100).toFixed(1));
	const bRound = Number((100 - pRound - tRound).toFixed(1));
	const uncertaintyMarginPct = Math.max(3, Math.min(24, Math.round(1.96 * Math.sqrt(.25 / Math.max(4, n)) * 100)));
	let statisticalConfidence = "DADOS INSUFICIENTES";
	let sampleQualityNote = `Amostra insuficiente (${n} jogadas, margem ±${uncertaintyMarginPct}%). Mínimo recomendado: 12–30 rodadas; os dados 2d6 são independentes.`;
	if (n >= 12 && n < 30) {
		statisticalConfidence = "BAIXA";
		sampleQualityNote = `Amostra inicial (${n} jogadas, margem ±${uncertaintyMarginPct}%): estimativa ancorada na probabilidade teórica 2d6 (44.4% / 44.4% / 11.3%).`;
	} else if (n >= 30 && n < 80) {
		statisticalConfidence = "MODERADA";
		sampleQualityNote = `Amostra moderada (${n} jogadas, margem ±${uncertaintyMarginPct}%): combina distribuição observada, calibração Brier e validação OOS.`;
	} else if (n >= 80) {
		statisticalConfidence = "ALTA";
		sampleQualityNote = `Amostra robusta (${n} jogadas, margem ±${uncertaintyMarginPct}%): pesos calibrados continuamente, sem garantia de resultado futuro.`;
	}
	return {
		reference,
		observed,
		modelEstimate: {
			player: pRound,
			tie: tRound,
			banker: bRound
		},
		uncertaintyMarginPct,
		statisticalConfidence,
		sampleQualityNote
	};
}
// src/modules/bacbo/patternEngine.ts
function emptyCounts() {
	return {
		P: 0,
		B: 0,
		T: 0
	};
}
function getMostFrequentOutcome(counts) {
	const entries = [
		["P", counts.P],
		["B", counts.B],
		["T", counts.T]
	];
	entries.sort((a, b) => b[1] - a[1]);
	if (entries[0][1] === 0) return null;
	if (entries[0][1] === entries[1][1]) return null;
	return entries[0][0];
}
function classifyConfidence(occurrences, nextCounts) {
	const totalFollow = nextCounts.P + nextCounts.B + nextCounts.T;
	if (occurrences < 4 || totalFollow < 4) return {
		sampleSufficient: false,
		label: "INSUFICIENTE"
	};
	const dominance = Math.max(nextCounts.P, nextCounts.B, nextCounts.T) / totalFollow;
	if (occurrences >= 10 && dominance >= .6) return {
		sampleSufficient: true,
		label: "CONSISTENTE"
	};
	if (occurrences >= 6 && dominance >= .52) return {
		sampleSufficient: true,
		label: "MODERADA"
	};
	return {
		sampleSufficient: true,
		label: "BAIXA"
	};
}
function scanSequenceOccurrences(seq, target, rounds, id, name, category) {
	if (seq.length < target.length) return null;
	let occurrences = 0;
	let lastOccurrenceRound = null;
	const nextCounts = emptyCounts();
	for (let i = 0; i <= seq.length - target.length; i++) {
		let match = true;
		for (let j = 0; j < target.length; j++) if (seq[i + j] !== target[j]) {
			match = false;
			break;
		}
		if (match) {
			occurrences++;
			lastOccurrenceRound = rounds[i + target.length - 1].roundNumber;
			if (i + target.length < seq.length) nextCounts[seq[i + target.length]]++;
		}
	}
	if (occurrences === 0) return null;
	const possibleWindows = Math.max(1, seq.length - target.length + 1);
	const repeatRatePct = occurrences / possibleWindows * 100;
	const conf = classifyConfidence(occurrences, nextCounts);
	return {
		id,
		name,
		category,
		sequence: target.join("-"),
		occurrences,
		repeatRatePct,
		lastOccurrenceRound,
		nextCounts,
		mostFrequentNext: conf.sampleSufficient ? getMostFrequentOutcome(nextCounts) : null,
		sampleSufficient: conf.sampleSufficient,
		confidenceLabel: conf.label
	};
}
function analyzeTotals(rounds) {
	const counts = /* @__PURE__ */ new Map();
	for (let t = 2; t <= 12; t++) counts.set(t, 0);
	let validTotalsCount = 0;
	let total2Count = 0;
	let total12Count = 0;
	let consecutiveEqualTotals = 0;
	let maxConsecutiveEqual = 0;
	let prevTotal = null;
	let absDiffSum = 0;
	let absDiffCount = 0;
	const outcomeFrequency = {
		P: 0,
		B: 0,
		T: 0
	};
	for (const r of rounds) {
		outcomeFrequency[r.outcome]++;
		const wt = r.winningTotal;
		if (wt !== null && wt >= 2 && wt <= 12) {
			validTotalsCount++;
			counts.set(wt, (counts.get(wt) ?? 0) + 1);
			if (wt === 2) total2Count++;
			if (wt === 12) total12Count++;
			if (prevTotal !== null && prevTotal === wt) {
				consecutiveEqualTotals++;
				if (consecutiveEqualTotals > maxConsecutiveEqual) maxConsecutiveEqual = consecutiveEqualTotals;
			} else consecutiveEqualTotals = 1;
			prevTotal = wt;
		} else {
			consecutiveEqualTotals = 0;
			prevTotal = null;
		}
		if (r.playerTotal !== null && r.bankerTotal !== null) {
			absDiffSum += Math.abs(r.playerTotal - r.bankerTotal);
			absDiffCount++;
		}
	}
	const list = Array.from(counts.entries()).map(([total, count]) => ({
		total,
		count
	}));
	const mostFrequentTotals = [...list].filter((x) => x.count > 0).sort((a, b) => b.count - a.count).slice(0, 4);
	const leastFrequentTotals = [...list].sort((a, b) => a.count - b.count).slice(0, 4);
	const alerts = [];
	const recent20 = rounds.slice(-20);
	const recent12Count = recent20.filter((r) => r.winningTotal === 12).length;
	const recent2Count = recent20.filter((r) => r.winningTotal === 2).length;
	if (recent12Count >= 2) alerts.push(`TOTAL 12 REPETIDO: ${recent12Count} ocorrências recentes.`);
	if (recent2Count >= 2) {
		const tailConsec2 = rounds.length >= 2 && rounds[rounds.length - 1].winningTotal === 2 && rounds[rounds.length - 2].winningTotal === 2;
		alerts.push(tailConsec2 ? "TOTAL 2: 2 ocorrências consecutivas." : `TOTAL 2 REPETIDO: ${recent2Count} ocorrências recentes.`);
	}
	if (rounds.length >= 2 && rounds[rounds.length - 1].winningTotal !== null && rounds[rounds.length - 1].winningTotal === rounds[rounds.length - 2].winningTotal) alerts.push(`TOTAIS CONSECUTIVOS IGUAIS: total ${rounds[rounds.length - 1].winningTotal} repetido na sequência.`);
	return {
		validTotalsCount,
		total2Count,
		total12Count,
		consecutiveEqualTotals: maxConsecutiveEqual,
		mostFrequentTotals,
		leastFrequentTotals,
		avgAbsDiff: absDiffCount > 0 ? absDiffSum / absDiffCount : null,
		outcomeFrequency,
		alerts
	};
}
function analyzePatterns(rounds) {
	const seq = rounds.map((r) => r.outcome);
	const totals = analyzeTotals(rounds);
	if (rounds.length === 0) return {
		discoveredPatterns: [],
		rowPatterns: [],
		colPatterns: [],
		totals,
		activePatternSummary: "Sem dados suficientes"
	};
	const candidates = [];
	for (const tpl of [
		{
			id: "pingpong_pb",
			name: "PING-PONG (P-B-P-B)",
			cat: "alternation",
			target: [
				"P",
				"B",
				"P",
				"B"
			]
		},
		{
			id: "pingpong_bp",
			name: "PING-PONG (B-P-B-P)",
			cat: "alternation",
			target: [
				"B",
				"P",
				"B",
				"P"
			]
		},
		{
			id: "2_1_bbp",
			name: "PADRÃO 2-1 (B-B-P-B-B-P)",
			cat: "two_one",
			target: [
				"B",
				"B",
				"P",
				"B",
				"B",
				"P"
			]
		},
		{
			id: "2_1_ppb",
			name: "PADRÃO 2-1 (P-P-B-P-P-B)",
			cat: "two_one",
			target: [
				"P",
				"P",
				"B",
				"P",
				"P",
				"B"
			]
		},
		{
			id: "2_1_short_bbp",
			name: "BLOCO 2-1 (B-B-P)",
			cat: "two_one",
			target: [
				"B",
				"B",
				"P"
			]
		},
		{
			id: "2_1_short_ppb",
			name: "BLOCO 2-1 (P-P-B)",
			cat: "two_one",
			target: [
				"P",
				"P",
				"B"
			]
		}
	]) {
		const found = scanSequenceOccurrences(seq, tpl.target, rounds, tpl.id, tpl.name, tpl.cat);
		if (found) candidates.push(found);
	}
	const ngramMap = /* @__PURE__ */ new Map();
	for (const blockLen of [
		2,
		3,
		4,
		5
	]) {
		if (seq.length < blockLen) continue;
		for (let i = 0; i <= seq.length - blockLen; i++) {
			const key = seq.slice(i, i + blockLen).join("-");
			const existing = ngramMap.get(key) ?? {
				len: blockLen,
				occurrences: 0,
				lastRound: rounds[i + blockLen - 1].roundNumber,
				nextCounts: emptyCounts()
			};
			existing.occurrences++;
			existing.lastRound = rounds[i + blockLen - 1].roundNumber;
			if (i + blockLen < seq.length) existing.nextCounts[seq[i + blockLen]]++;
			ngramMap.set(key, existing);
		}
	}
	const dynamicBlocks = [];
	for (const [key, data] of ngramMap.entries()) {
		const minOcc = data.len === 2 ? 3 : 2;
		if (data.occurrences < minOcc) continue;
		const possible = Math.max(1, seq.length - data.len + 1);
		const conf = classifyConfidence(data.occurrences, data.nextCounts);
		dynamicBlocks.push({
			id: `ngram_${data.len}_${key}`,
			name: `BLOCO DESCOBERTO (${data.len})`,
			category: "block",
			sequence: key,
			occurrences: data.occurrences,
			repeatRatePct: data.occurrences / possible * 100,
			lastOccurrenceRound: data.lastRound,
			nextCounts: data.nextCounts,
			mostFrequentNext: conf.sampleSufficient ? getMostFrequentOutcome(data.nextCounts) : null,
			sampleSufficient: conf.sampleSufficient,
			confidenceLabel: conf.label
		});
	}
	const existingSeqs = new Set(candidates.map((c) => c.sequence));
	dynamicBlocks.filter((b) => !existingSeqs.has(b.sequence)).sort((a, b) => b.occurrences - a.occurrences || b.sequence.length - a.sequence.length).slice(0, 10).forEach((b) => candidates.push(b));
	if (seq.length >= 6) {
		let switches = 0;
		for (let i = 1; i < seq.length; i++) if (seq[i] !== seq[i - 1]) switches++;
		const switchRate = switches / (seq.length - 1) * 100;
		if (switchRate >= 58) candidates.push({
			id: "irregular_alt",
			name: "ALTERNÂNCIA IRREGULAR",
			category: "irregular",
			sequence: seq.slice(-6).join("-"),
			occurrences: switches,
			repeatRatePct: switchRate,
			lastOccurrenceRound: rounds[rounds.length - 1].roundNumber,
			nextCounts: emptyCounts(),
			mostFrequentNext: null,
			sampleSufficient: seq.length >= 12,
			confidenceLabel: seq.length >= 20 ? "BAIXA" : "INSUFICIENTE"
		});
	}
	const rowPatterns = [];
	for (let row = 0; row < 6; row++) {
		const rowItems = rounds.filter((_, idx) => idx % 6 === row);
		if (rowItems.length === 0) continue;
		let p = 0;
		let b = 0;
		let t = 0;
		for (const item of rowItems) if (item.outcome === "P") p++;
		else if (item.outcome === "B") b++;
		else t++;
		let desc = "Distribuição equilibrada";
		if (rowItems.length >= 3) {
			if (b > p + 1) desc = `Predominância de Banker (${b}B vs ${p}P)`;
			else if (p > b + 1) desc = `Predominância de Player (${p}P vs ${b}B)`;
			else desc = `Alternância equilibrada (${p}P / ${b}B / ${t}T)`;
		}
		rowPatterns.push({
			rowOrCol: `Linha ${row + 1}`,
			sampleCount: rowItems.length,
			playerCount: p,
			bankerCount: b,
			tieCount: t,
			description: desc
		});
	}
	const colPatterns = [];
	const totalCols = Math.ceil(rounds.length / 6);
	const startCol = Math.max(0, totalCols - 6);
	for (let col = startCol; col < totalCols; col++) {
		const colItems = rounds.slice(col * 6, (col + 1) * 6);
		let p = 0;
		let b = 0;
		let t = 0;
		let switches = 0;
		for (let i = 0; i < colItems.length; i++) {
			const o = colItems[i].outcome;
			if (o === "P") p++;
			else if (o === "B") b++;
			else t++;
			if (i > 0 && colItems[i].outcome !== colItems[i - 1].outcome) switches++;
		}
		const desc = colItems.length >= 3 && switches >= colItems.length - 2 ? "Coluna alternada" : b > p ? `Coluna Banker (${b}B / ${p}P)` : p > b ? `Coluna Player (${p}P / ${b}B)` : "Coluna neutra";
		colPatterns.push({
			rowOrCol: `Coluna ${col + 1}`,
			sampleCount: colItems.length,
			playerCount: p,
			bankerCount: b,
			tieCount: t,
			description: desc
		});
	}
	let activePatternSummary = "Em observação";
	const tail4 = seq.slice(-4).join("-");
	const tail6 = seq.slice(-6).join("-");
	if (tail4 === "P-B-P-B" || tail4 === "B-P-B-P") activePatternSummary = `Ping-Pong (${tail4})`;
	else if (tail6 === "B-B-P-B-B-P" || tail6 === "P-P-B-P-P-B") activePatternSummary = `Padrão 2-1 (${tail6})`;
	else if (seq.length >= 3) {
		const last = seq[seq.length - 1];
		let run = 0;
		for (let i = seq.length - 1; i >= 0 && seq[i] === last; i--) run++;
		if (run >= 2) activePatternSummary = `Corrida ${run}x ${last === "P" ? "Player" : last === "B" ? "Banker" : "Tie"}`;
		else {
			const counts3 = seq.slice(-3);
			activePatternSummary = `${counts3.filter((x) => x === "B").length} Banker, ${counts3.filter((x) => x === "P").length} Player (últimos 3)`;
		}
	}
	candidates.sort((a, b) => b.occurrences - a.occurrences);
	return {
		discoveredPatterns: candidates,
		rowPatterns,
		colPatterns,
		totals,
		activePatternSummary
	};
}
// src/modules/bacbo/statisticsEngine.ts
function makeStat(label) {
	return {
		label,
		suggestions: 0,
		hits: 0,
		misses: 0,
		hitRatePct: 0,
		errorRatePct: 0
	};
}
function addOutcome(stat, hit) {
	stat.suggestions++;
	if (hit) stat.hits++;
	else stat.misses++;
	stat.hitRatePct = stat.suggestions > 0 ? stat.hits / stat.suggestions * 100 : 0;
	stat.errorRatePct = stat.suggestions > 0 ? stat.misses / stat.suggestions * 100 : 0;
}
function computeBacBoStatistics(rounds, strategiesPerf, roundEvaluations) {
	const overall = makeStat("Previsões Ao Vivo");
	const placedBets = makeStat("Apostas Efetivamente Realizadas");
	const livePredictions = makeStat("Previsões Ao Vivo");
	const historicalBacktest = makeStat("Backtest Histórico (Simulação)");
	const last50 = makeStat("Últimas 50 Previsões Ao Vivo");
	const last100 = makeStat("Últimas 100 Previsões Ao Vivo");
	const byOption = {
		P: makeStat("Azul (Jogador)"),
		B: makeStat("Vermelho (Banca)"),
		T: makeStat("Amarelo (Empate)")
	};
	const byBetOption = {
		P: makeStat("Azul (Jogador)"),
		B: makeStat("Vermelho (Banca)"),
		T: makeStat("Amarelo (Empate)"),
		PT: makeStat("Dupla: Azul + Amarelo"),
		BT: makeStat("Dupla: Vermelho + Amarelo"),
		NONE: makeStat("Aguardar")
	};
	const duringBankerRun = makeStat("Durante Corridas Vermelho");
	const duringPlayerRun = makeStat("Durante Corridas Azul");
	const len2 = makeStat("Corridas 2x");
	const len3 = makeStat("Corridas 3x");
	const len4 = makeStat("Corridas 4x");
	const len5Plus = makeStat("Corridas 5x+");
	const patternCategories = [
		"Sniper 2x2x2",
		"Escadinha 3-2-1",
		"Surf",
		"Quebra de Surf",
		"Números Iguais",
		"Números Opostos",
		"Sequência [Núm, Cor]",
		"Xadrez",
		"Ping-Pong",
		"Padrão 2-1",
		"Repetição",
		"Alternância",
		"Aprendizagem"
	];
	const byPatternMap = /* @__PURE__ */ new Map();
	for (const cat of patternCategories) byPatternMap.set(cat, makeStat(cat));
	const evaluatedLiveEvents = [];
	const evalHistory = [];
	let importedCount = 0;
	let liveCount = 0;
	for (let i = 0; i < rounds.length; i++) {
		const r = rounds[i];
		const isImported = r.source === "import";
		if (isImported) importedCount++;
		else liveCount++;
		if (isImported) {
			if (i >= 8) {
				const evalPrev = roundEvaluations?.[i] ?? (roundEvaluations ? void 0 : evaluateCurrentConsensus(rounds.slice(Math.max(0, i - 90), i)));
				if (evalPrev && evalPrev.recommendedBet !== "NONE") addOutcome(historicalBacktest, didBetOptionHit(evalPrev.recommendedBet, r.outcome));
			}
			continue;
		}
		if (!r.predictionBefore) continue;
		const betOption = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? "NONE";
		if (betOption === "NONE") continue;
		const patternTags = r.predictionBefore.detectedPatterns ?? [];
		const surfStatus = r.predictionBefore.surfStatus ?? "SEM_SURF";
		const assignedProbPct = Number((r.predictionBefore.realisticProbPct ?? r.predictionBefore.confidencePct ?? 50).toFixed(1));
		const isHit = didBetOptionHit(betOption, r.outcome);
		const wasBetPlaced = r.betPlaced !== false;
		addOutcome(overall, isHit);
		addOutcome(livePredictions, isHit);
		if (wasBetPlaced) addOutcome(placedBets, isHit);
		addOutcome(byBetOption[betOption], isHit);
		if (betOption === "P") addOutcome(byOption.P, r.outcome === "P");
		else if (betOption === "B") addOutcome(byOption.B, r.outcome === "B");
		else if (betOption === "T") addOutcome(byOption.T, r.outcome === "T");
		else if (betOption === "PT") {
			addOutcome(byOption.P, r.outcome === "P" || r.outcome === "T");
			addOutcome(byOption.T, r.outcome === "T");
		} else if (betOption === "BT") {
			addOutcome(byOption.B, r.outcome === "B" || r.outcome === "T");
			addOutcome(byOption.T, r.outcome === "T");
		}
		evaluatedLiveEvents.push({
			bet: betOption,
			hit: isHit
		});
		evalHistory.push({
			roundNumber: r.roundNumber,
			predictedBet: betOption,
			predictedLabel: formatBetOptionShort(betOption),
			assignedProbPct,
			actualOutcome: r.outcome,
			actualWinningTotal: r.winningTotal,
			actualLabel: formatOutcomeShort(r.outcome),
			hit: isHit,
			tieCovered: (betOption === "PT" || betOption === "BT") && r.outcome === "T",
			betPlaced: wasBetPlaced,
			surfStatus
		});
		if (i > 0) {
			const prevOutcome = rounds[i - 1].outcome;
			let runLen = 0;
			for (let k = i - 1; k >= 0 && rounds[k].outcome === prevOutcome; k--) runLen++;
			if (runLen >= 2) {
				if (prevOutcome === "B") addOutcome(duringBankerRun, isHit);
				if (prevOutcome === "P") addOutcome(duringPlayerRun, isHit);
				if (runLen === 2) addOutcome(len2, isHit);
				else if (runLen === 3) addOutcome(len3, isHit);
				else if (runLen === 4) addOutcome(len4, isHit);
				else if (runLen >= 5) addOutcome(len5Plus, isHit);
			}
		}
		const uniqueTags = new Set(patternTags);
		for (const tag of uniqueTags) {
			const pStat = byPatternMap.get(tag);
			if (pStat) addOutcome(pStat, isHit);
		}
	}
	for (const ev of evaluatedLiveEvents.slice(-50)) addOutcome(last50, ev.hit);
	for (const ev of evaluatedLiveEvents.slice(-100)) addOutcome(last100, ev.hit);
	const byStrategy = strategiesPerf.map((s) => ({
		label: s.name,
		suggestions: s.suggestionsCount,
		hits: s.hits,
		misses: s.misses,
		hitRatePct: s.hitRatePct,
		errorRatePct: s.suggestionsCount > 0 ? s.misses / s.suggestionsCount * 100 : 0
	}));
	return {
		overall,
		placedBets,
		livePredictions,
		historicalBacktest,
		importedCount,
		liveCount,
		last50,
		last100,
		byOption,
		byBetOption,
		last5Evaluations: evalHistory.slice(-5),
		byStrategy,
		byStreakSide: {
			duringBankerRun,
			duringPlayerRun
		},
		byStreakLength: {
			len2,
			len3,
			len4,
			len5Plus
		},
		byPattern: Array.from(byPatternMap.values())
	};
}
// src/modules/bacbo/bacboResultProcessor.ts
function isValidDie(v) {
	return Number.isInteger(v) && v >= 1 && v <= 6;
}
function isValidTotal(v) {
	return typeof v === "number" && Number.isInteger(v) && v >= 2 && v <= 12;
}
function validateAndBuildBacBoRound(raw, existingRounds, predictionBefore) {
	let pDice = raw.playerDice ?? null;
	let bDice = raw.bankerDice ?? null;
	let pTotal = raw.playerTotal ?? null;
	let bTotal = raw.bankerTotal ?? null;
	if (pDice) {
		if (!isValidDie(pDice[0]) || !isValidDie(pDice[1])) return {
			valid: false,
			reason: "Dados Player inválidos (devem ser 1..6)."
		};
		const sumP = pDice[0] + pDice[1];
		if (pTotal !== null && pTotal !== sumP) return {
			valid: false,
			reason: "Soma dos dados Player não corresponde ao total."
		};
		pTotal = sumP;
	}
	if (bDice) {
		if (!isValidDie(bDice[0]) || !isValidDie(bDice[1])) return {
			valid: false,
			reason: "Dados Banker inválidos (devem ser 1..6)."
		};
		const sumB = bDice[0] + bDice[1];
		if (bTotal !== null && bTotal !== sumB) return {
			valid: false,
			reason: "Soma dos dados Banker não corresponde ao total."
		};
		bTotal = sumB;
	}
	if (pTotal !== null && !isValidTotal(pTotal)) return {
		valid: false,
		reason: "Total Player fora do intervalo válido (2..12)."
	};
	if (bTotal !== null && !isValidTotal(bTotal)) return {
		valid: false,
		reason: "Total Banker fora do intervalo válido (2..12)."
	};
	let outcome = raw.outcome ?? null;
	if (pTotal !== null && bTotal !== null) {
		const derived = pTotal > bTotal ? "P" : bTotal > pTotal ? "B" : "T";
		if (outcome && outcome !== derived) return {
			valid: false,
			reason: `Inconsistência: totais (${pTotal} vs ${bTotal}) indicam ${derived}, mas recebido ${outcome}.`
		};
		outcome = derived;
	}
	if (outcome !== "P" && outcome !== "B" && outcome !== "T") return {
		valid: false,
		reason: "Resultado incompleto (deve ser P, B ou T)."
	};
	let winningTotal = raw.winningTotal ?? null;
	if (winningTotal !== null && !isValidTotal(winningTotal)) return {
		valid: false,
		reason: "Total vencedor inválido (deve ser 2..12)."
	};
	if (winningTotal === null && pTotal !== null && bTotal !== null) winningTotal = outcome === "P" ? pTotal : outcome === "B" ? bTotal : pTotal;
	const nextRoundNumber = existingRounds.length > 0 ? existingRounds[existingRounds.length - 1].roundNumber + 1 : 1;
	const timestamp = raw.timestamp ?? (/* @__PURE__ */ new Date()).toISOString();
	if (raw.source === "ocr" && !raw.skipDuplicateWindow && existingRounds.length > 0) {
		const prev = existingRounds[existingRounds.length - 1];
		const dt = Math.abs(Date.parse(timestamp) - Date.parse(prev.timestamp));
		if (!Number.isNaN(dt) && dt < 1200 && prev.outcome === outcome && prev.winningTotal === winningTotal && prev.playerTotal === pTotal && prev.bankerTotal === bTotal) return {
			valid: false,
			reason: "Leitura OCR duplicada ignorada."
		};
	}
	const isBetPlaced = raw.source === "import" ? false : typeof raw.betPlaced === "boolean" ? raw.betPlaced : Boolean(predictionBefore && (predictionBefore.recommendedBet ?? predictionBefore.suggestion) !== "NONE");
	return {
		valid: true,
		record: {
			id: `bb_${nextRoundNumber}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
			roundNumber: nextRoundNumber,
			timestamp,
			outcome,
			playerTotal: pTotal,
			bankerTotal: bTotal,
			winningTotal,
			playerDice: pDice,
			bankerDice: bDice,
			source: raw.source,
			betPlaced: isBetPlaced,
			predictionBefore: predictionBefore ?? null
		}
	};
}
// src/modules/bacbo/bacboOcr.ts
/**
* Converte eventos do leitor nativo Android (mais recente no índice 0)
* para novos registros cronológicos validados, evitando qualquer duplicação.
*/
function processNativeBacBoDetection(itemsNewestFirst, isFullPlate, existingRounds, currentPrediction) {
	if (!itemsNewestFirst || itemsNewestFirst.length === 0) return {
		newRecords: [],
		ignoredCount: 0,
		lastDetectedSummary: "Sem leitura"
	};
	const chronological = [...itemsNewestFirst].reverse();
	const sig = (o, t) => `${o}:${t ?? -1}`;
	let toInsert = chronological;
	if (isFullPlate && existingRounds.length > 0) {
		const tailSigs = existingRounds.slice(-Math.min(6, existingRounds.length)).map((r) => sig(r.outcome, r.winningTotal));
		const incomingSigs = chronological.map((c) => sig(c.outcome, c.total > 0 ? c.total : null));
		let matchedEndIdx = -1;
		for (let endIdx = incomingSigs.length; endIdx >= tailSigs.length; endIdx--) {
			let ok = true;
			for (let k = 0; k < tailSigs.length; k++) {
				const inc = incomingSigs[endIdx - tailSigs.length + k];
				const prevSig = tailSigs[k];
				if (inc !== prevSig) {
					const [incOut, incTot] = inc.split(":");
					const [prevOut, prevTot] = prevSig.split(":");
					if (!(incOut === prevOut && (incTot === "-1" || prevTot === "-1"))) {
						ok = false;
						break;
					}
				}
			}
			if (ok) {
				matchedEndIdx = endIdx;
				break;
			}
		}
		if (matchedEndIdx >= 0) toInsert = chronological.slice(matchedEndIdx);
		else if (existingRounds.length >= 4) {
			const last = existingRounds[existingRounds.length - 1];
			const newest = itemsNewestFirst[0];
			const newestTotal = newest.total > 0 ? newest.total : null;
			if (last.outcome === newest.outcome && (last.winningTotal === newestTotal || last.winningTotal === null || newestTotal === null)) toInsert = [];
		}
	}
	const created = [];
	let ignored = 0;
	const runningRounds = [...existingRounds];
	const isBatch = toInsert.length > 1;
	const baseNow = Date.now();
	for (let idx = 0; idx < toInsert.length; idx++) {
		const item = toInsert[idx];
		const validTotal = item.total >= 2 && item.total <= 12 ? item.total : null;
		const validP = typeof item.playerTotal === "number" && item.playerTotal >= 2 && item.playerTotal <= 12 ? item.playerTotal : null;
		const validB = typeof item.bankerTotal === "number" && item.bankerTotal >= 2 && item.bankerTotal <= 12 ? item.bankerTotal : null;
		let useP = validP;
		let useB = validB;
		if (useP !== null && useB !== null) {
			if ((useP > useB ? "P" : useB > useP ? "B" : "T") !== item.outcome) {
				useP = null;
				useB = null;
			}
		} else {
			useP = null;
			useB = null;
		}
		const roundTimestamp = isBatch ? (/* @__PURE__ */ new Date(baseNow - (toInsert.length - 1 - idx) * 2e4)).toISOString() : new Date(baseNow).toISOString();
		const res = validateAndBuildBacBoRound({
			outcome: item.outcome,
			playerTotal: useP,
			bankerTotal: useB,
			winningTotal: validTotal,
			source: "ocr",
			timestamp: roundTimestamp,
			skipDuplicateWindow: isBatch
		}, runningRounds, !isBatch ? currentPrediction : null);
		if (res.valid && res.record) {
			created.push(res.record);
			runningRounds.push(res.record);
		} else ignored++;
	}
	const head = itemsNewestFirst[0];
	const scorePart = typeof head.playerTotal === "number" && head.playerTotal >= 2 && typeof head.bankerTotal === "number" && head.bankerTotal >= 2 ? ` ${head.playerTotal}×${head.bankerTotal}` : head.total >= 2 && head.total <= 12 ? ` (${head.total})` : "";
	const summary = `${head.outcome === "P" ? "Player" : head.outcome === "B" ? "Banker" : "Tie"}${scorePart}`;
	return {
		newRecords: created,
		ignoredCount: ignored,
		lastDetectedSummary: summary
	};
}
/**
* Converte RGB (0..255) para HSV (H: 0..360, S: 0..1, V: 0..1).
*/
function rgbToHsv(r, g, b) {
	const rf = r / 255;
	const gf = g / 255;
	const bf = b / 255;
	const maxC = Math.max(rf, gf, bf);
	const delta = maxC - Math.min(rf, gf, bf);
	let h = 0;
	if (delta > 1e-4) {
		if (maxC === rf) h = 60 * ((gf - bf) / delta % 6);
		else if (maxC === gf) h = 60 * ((bf - rf) / delta + 2);
		else h = 60 * ((rf - gf) / delta + 4);
		if (h < 0) h += 360;
	}
	const s = maxC > 0 ? delta / maxC : 0;
	return [
		h,
		s,
		maxC
	];
}
/**
* Classifica um pixel de círculo Bac Bo (P = Azul, B = Vermelho, T = Dourado/Mostarda/Verde)
* filtrando tinta branca de dígitos, fundo branco/cinza da grelha e feltro castanho escuro.
*/
function classifyBacBoPixelHsv(r, g, b) {
	const [h, s, v] = rgbToHsv(r, g, b);
	if (s < .16 || v < .16) return null;
	if (s < .22 && v > .65) return null;
	if (h >= 186 && h <= 255 && s >= .17 && v >= .22) return "P";
	if ((h <= 20 || h >= 330) && s >= .24 && v >= .22) return "B";
	if (h >= 24 && h <= 62 && s >= .4 && v >= .6 || h >= 82 && h <= 165 && s >= .26) return "T";
	return null;
}
function isWhiteGridBackgroundPixel(r, g, b) {
	const [, s, v] = rgbToHsv(r, g, b);
	return s <= .22 && v >= .72;
}
function isWhiteGlyphPixel(r, g, b) {
	const maxC = Math.max(r, g, b);
	const minC = Math.min(r, g, b);
	return (r + g + b) / 3 >= 182 && maxC >= 195 && maxC - minC <= 64;
}
var GLYPH_TEMPLATES_5X7 = {
	"0": [
		"01110",
		"10001",
		"10001",
		"10001",
		"10001",
		"10001",
		"01110"
	],
	"1": [
		"00100",
		"01100",
		"10100",
		"00100",
		"00100",
		"00100",
		"11111"
	],
	"2": [
		"01110",
		"10001",
		"00001",
		"00110",
		"01000",
		"10000",
		"11111"
	],
	"3": [
		"11110",
		"00001",
		"00001",
		"01110",
		"00001",
		"00001",
		"11110"
	],
	"4": [
		"00010",
		"00110",
		"01010",
		"10010",
		"11111",
		"00010",
		"00010"
	],
	"5": [
		"11111",
		"10000",
		"11110",
		"00001",
		"00001",
		"10001",
		"01110"
	],
	"6": [
		"01110",
		"10000",
		"10000",
		"11110",
		"10001",
		"10001",
		"01110"
	],
	"7": [
		"11111",
		"00001",
		"00010",
		"00100",
		"01000",
		"01000",
		"01000"
	],
	"8": [
		"01110",
		"10001",
		"10001",
		"01110",
		"10001",
		"10001",
		"01110"
	],
	"9": [
		"01110",
		"10001",
		"10001",
		"01111",
		"00001",
		"00001",
		"01110"
	],
	P: [
		"11110",
		"10001",
		"10001",
		"11110",
		"10000",
		"10000",
		"10000"
	],
	B: [
		"11110",
		"10001",
		"10001",
		"11110",
		"10001",
		"10001",
		"11110"
	],
	T: [
		"11111",
		"00100",
		"00100",
		"00100",
		"00100",
		"00100",
		"00100"
	]
};
function scoreGlyphPatch(grid, gw, xStart, xEnd, yStart, yEnd, candidates) {
	const bw = xEnd - xStart + 1;
	const bh = yEnd - yStart + 1;
	if (bw < 2 || bh < 4) return null;
	const sampled = /* @__PURE__ */ new Float32Array(35);
	for (let ty = 0; ty < 7; ty++) {
		const sy0 = yStart + Math.floor(ty * bh / 7);
		const sy1 = Math.max(sy0, yStart + Math.floor((ty + 1) * bh / 7) - 1);
		for (let tx = 0; tx < 5; tx++) {
			const sx0 = xStart + Math.floor(tx * bw / 5);
			const sx1 = Math.max(sx0, xStart + Math.floor((tx + 1) * bw / 5) - 1);
			let sum = 0;
			let cnt = 0;
			for (let yy = sy0; yy <= sy1; yy++) for (let xx = sx0; xx <= sx1; xx++) {
				sum += grid[yy * gw + xx];
				cnt++;
			}
			sampled[ty * 5 + tx] = cnt > 0 ? sum / cnt >= .36 ? 1 : 0 : 0;
		}
	}
	let bestChar = "";
	let bestScore = -999;
	for (const ch of candidates) {
		const tpl = GLYPH_TEMPLATES_5X7[ch];
		let tp = 0;
		let fp = 0;
		let fn = 0;
		for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
			const tVal = tpl[r][c] === "1" ? 1 : 0;
			const sVal = sampled[r * 5 + c];
			if (tVal === 1 && sVal === 1) tp++;
			else if (tVal === 0 && sVal === 1) fp++;
			else if (tVal === 1 && sVal === 0) fn++;
		}
		const union = tp + fp + fn;
		const iou = union > 0 ? tp / union : 0;
		if (iou > bestScore) {
			bestScore = iou;
			bestChar = ch;
		}
	}
	return bestChar ? {
		char: bestChar,
		score: bestScore
	} : null;
}
/**
* Reconhece números brancos (2..12) impressos dentro de uma bola colorida do Bead Plate.
* Retorna null se a célula contiver apenas letras (P/B/T) ou baixa nitidez.
*/
function recognizeBeadBallNumber(data, width, height, x0, x1, y0, y1) {
	const cw = x1 - x0 + 1;
	const ch = y1 - y0 + 1;
	if (cw < 10 || ch < 10) return null;
	const padX = Math.max(1, Math.floor(cw * .04));
	const padY = Math.max(1, Math.floor(ch * .04));
	const rx0 = Math.max(0, x0 + padX);
	const rx1 = Math.min(width - 1, x1 - padX);
	const ry0 = Math.max(0, y0 + padY);
	const ry1 = Math.min(height - 1, y1 - padY);
	const rw = rx1 - rx0 + 1;
	const rh = ry1 - ry0 + 1;
	if (rw < 7 || rh < 7) return null;
	const mask = new Uint8Array(rw * rh);
	let whiteCount = 0;
	let minGX = rw;
	let maxGX = -1;
	let minGY = rh;
	let maxGY = -1;
	for (let y = ry0; y <= ry1; y++) for (let x = rx0; x <= rx1; x++) {
		const idx = (y * width + x) * 4;
		if (isWhiteGlyphPixel(data[idx], data[idx + 1], data[idx + 2])) {
			const lx = x - rx0;
			const ly = y - ry0;
			mask[ly * rw + lx] = 1;
			whiteCount++;
			if (lx < minGX) minGX = lx;
			if (lx > maxGX) maxGX = lx;
			if (ly < minGY) minGY = ly;
			if (ly > maxGY) maxGY = ly;
		}
	}
	if (whiteCount < 6 || maxGX <= minGX || maxGY <= minGY) return null;
	const gw = maxGX - minGX + 1;
	const gh = maxGY - minGY + 1;
	if (gh < 5 || gh > rh * .92 || gw > rw * .95) return null;
	const colCounts = new Array(gw).fill(0);
	for (let lx = minGX; lx <= maxGX; lx++) {
		let c = 0;
		for (let ly = minGY; ly <= maxGY; ly++) c += mask[ly * rw + lx];
		colCounts[lx - minGX] = c;
	}
	let splitRel = -1;
	if (gw >= 7 && gw / gh >= .68) {
		let minColVal = 999;
		const searchStart = Math.max(2, Math.floor(gw * .16));
		const searchEnd = Math.min(gw - 3, Math.floor(gw * .68));
		for (let k = searchStart; k <= searchEnd; k++) if (colCounts[k] < minColVal) {
			minColVal = colCounts[k];
			splitRel = k;
		}
		if (minColVal > Math.max(1, Math.floor(gh * .22))) splitRel = -1;
	}
	if (splitRel > 0) {
		let leftEnd = minGX + splitRel - (colCounts[splitRel] === 0 ? 1 : 0);
		let rightStart = minGX + splitRel + 1;
		while (leftEnd > minGX && colCounts[leftEnd - minGX] === 0) leftEnd--;
		while (rightStart < maxGX && colCounts[rightStart - minGX] === 0) rightStart++;
		if (leftEnd >= minGX + 1 && maxGX >= rightStart + 1) {
			const leftRes = scoreGlyphPatch(mask, rw, minGX, leftEnd, minGY, maxGY, [
				"1",
				"7",
				"2"
			]);
			const rightRes = scoreGlyphPatch(mask, rw, rightStart, maxGX, minGY, maxGY, [
				"0",
				"1",
				"2",
				"8"
			]);
			if (leftRes && rightRes && leftRes.char === "1" && (rightRes.char === "0" || rightRes.char === "1" || rightRes.char === "2") && leftRes.score >= .36 && rightRes.score >= .38) {
				const val = 10 + Number(rightRes.char);
				if (val >= 10 && val <= 12) return val;
			}
		}
	}
	const singleRes = scoreGlyphPatch(mask, rw, minGX, maxGX, minGY, maxGY, [
		"2",
		"3",
		"4",
		"5",
		"6",
		"7",
		"8",
		"9",
		"P",
		"B",
		"T"
	]);
	if (!singleRes || singleRes.score < .42) return null;
	if (singleRes.char === "P" || singleRes.char === "B" || singleRes.char === "T") return null;
	const num = Number(singleRes.char);
	return Number.isInteger(num) && num >= 2 && num <= 9 ? num : null;
}
/**
* Detetor determinístico offline da grelha Bead Plate (6 linhas) sobre buffer RGBA.
* 1) Isola âncoras Azuis (P) e Vermelhas (B) para eliminar bordas externas castanhas/douradas
* 2) Segmenta colunas preenchidas e até 6 linhas da grelha
* 3) Valida contexto de grelha branca para colunas puramente Tie
* 4) Extrai cor (P/B/T) E número branco interno (2..12) em ordem cronológica (esq->dir, topo->base).
*/
function scanBacBoBeadPlateCanvasData(data, width, height) {
	if (width < 48 || height < 24) return [];
	const step = Math.max(1, Math.floor(Math.min(width, height) / 90));
	let anchorMinX = width;
	let anchorMaxX = -1;
	let anchorMinY = height;
	let anchorMaxY = -1;
	let anchorCount = 0;
	for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
		const idx = (y * width + x) * 4;
		const [h, s, v] = rgbToHsv(data[idx], data[idx + 1], data[idx + 2]);
		if (h >= 188 && h <= 254 && s >= .18 && v >= .22 || (h <= 20 || h >= 330) && s >= .24 && v >= .22) {
			anchorCount++;
			if (x < anchorMinX) anchorMinX = x;
			if (x > anchorMaxX) anchorMaxX = x;
			if (y < anchorMinY) anchorMinY = y;
			if (y > anchorMaxY) anchorMaxY = y;
		}
	}
	let gridTop = 0;
	let gridBottom = height - 1;
	let scanLeft = 0;
	let scanRight = width - 1;
	if (anchorCount >= 10 && anchorMaxY > anchorMinY + 12 && anchorMaxX > anchorMinX + 12) {
		const spanY = anchorMaxY - anchorMinY;
		const padY = Math.max(2, Math.round(spanY * .045));
		gridTop = Math.max(0, anchorMinY - padY);
		gridBottom = Math.min(height - 1, anchorMaxY + padY);
		const estRowH = Math.max(8, Math.floor((gridBottom - gridTop) / 6));
		scanLeft = Math.max(0, anchorMinX - Math.round(estRowH * .25));
		scanRight = Math.min(width - 1, anchorMaxX + Math.round(estRowH * 1.15));
	}
	const gridH = gridBottom - gridTop + 1;
	const rows = gridH >= 48 ? 6 : 1;
	const rowH = gridH / rows;
	const colStep = Math.max(1, Math.round(rowH / 12));
	const yStep = Math.max(1, Math.round(rowH / 10));
	const xBins = Math.max(1, Math.floor((scanRight - scanLeft) / colStep) + 1);
	const colHits = new Array(xBins).fill(0);
	let yRowsChecked = 0;
	const yStartScan = gridTop + Math.max(1, Math.round(rowH * .12));
	const yEndScan = gridBottom - Math.round(rowH * .12);
	for (let y = yStartScan; y <= yEndScan; y += yStep) {
		yRowsChecked++;
		for (let bi = 0; bi < xBins; bi++) {
			const x = Math.min(scanRight, scanLeft + bi * colStep);
			const idx = (y * width + x) * 4;
			if (classifyBacBoPixelHsv(data[idx], data[idx + 1], data[idx + 2])) colHits[bi]++;
		}
	}
	if (yRowsChecked < 3) return [];
	const minColBinHits = Math.max(2, Math.floor(yRowsChecked / 7));
	const rawBands = [];
	let inBand = false;
	let bandStart = scanLeft;
	for (let bi = 0; bi < xBins; bi++) {
		const x = Math.min(scanRight, scanLeft + bi * colStep);
		if (colHits[bi] >= minColBinHits) {
			if (!inBand) {
				inBand = true;
				bandStart = x;
			}
		} else if (inBand) {
			if (x - bandStart >= Math.max(4, rowH * .35)) rawBands.push({
				xStart: bandStart,
				xEnd: x
			});
			inBand = false;
		}
	}
	if (inBand && scanRight - bandStart >= Math.max(4, rowH * .35)) rawBands.push({
		xStart: bandStart,
		xEnd: scanRight
	});
	const colIntervals = [];
	for (const band of rawBands) {
		const bw = band.xEnd - band.xStart;
		if (band.xStart <= 2 && bw < rowH * .45) continue;
		const subCols = bw < rowH * 1.45 ? 1 : Math.max(1, Math.round(bw / Math.max(6, rowH * .98)));
		const subW = bw / subCols;
		for (let sc = 0; sc < subCols; sc++) {
			const c0 = Math.round(band.xStart + sc * subW);
			const c1 = Math.round(band.xStart + (sc + 1) * subW);
			if (c1 - c0 >= 4) colIntervals.push({
				xStart: c0,
				xEnd: c1
			});
		}
	}
	const cells = [];
	let acceptedColIdx = 0;
	for (const col of colIntervals) {
		const marginX = Math.max(1, Math.floor((col.xEnd - col.xStart) / 6));
		const x0 = Math.max(0, col.xStart + marginX);
		const x1 = Math.min(width - 1, col.xEnd - marginX);
		if (x1 <= x0) continue;
		const cxCol = Math.floor((x0 + x1) / 2);
		let whiteBgSamples = 0;
		let colPbCount = 0;
		for (let y = gridTop; y <= gridBottom; y += Math.max(1, Math.floor(rowH / 6))) {
			const idx = (y * width + cxCol) * 4;
			if (isWhiteGridBackgroundPixel(data[idx], data[idx + 1], data[idx + 2])) whiteBgSamples++;
			const out = classifyBacBoPixelHsv(data[idx], data[idx + 1], data[idx + 2]);
			if (out === "P" || out === "B") colPbCount++;
		}
		if (colPbCount === 0 && whiteBgSamples < 2) continue;
		const colCells = [];
		for (let r = 0; r < rows; r++) {
			const y0 = Math.max(0, Math.round(gridTop + r * rowH + rowH * .14));
			const y1 = Math.min(height - 1, Math.round(gridTop + (r + 1) * rowH - rowH * .14));
			if (y1 <= y0) continue;
			let votesP = 0;
			let votesB = 0;
			let votesT = 0;
			let totalSamples = 0;
			const sx = Math.max(1, Math.floor((x1 - x0) / 4));
			const sy = Math.max(1, Math.floor((y1 - y0) / 4));
			for (let y = y0; y <= y1; y += sy) for (let x = x0; x <= x1; x += sx) {
				totalSamples++;
				const idx = (y * width + x) * 4;
				const rVal = data[idx];
				const gVal = data[idx + 1];
				const bVal = data[idx + 2];
				let out = classifyBacBoPixelHsv(rVal, gVal, bVal);
				if (!out && whiteBgSamples >= 2) {
					const [h, s, v] = rgbToHsv(rVal, gVal, bVal);
					if (h >= 20 && h <= 64 && s >= .36 && v >= .5) out = "T";
				}
				if (out === "P") votesP++;
				else if (out === "B") votesB++;
				else if (out === "T") votesT++;
			}
			const best = Math.max(votesP, votesB, votesT);
			if (totalSamples >= 4 && best >= Math.max(3, Math.floor(totalSamples * .2))) {
				const outcome = votesP === best ? "P" : votesT === best ? "T" : "B";
				const detectedNumber = recognizeBeadBallNumber(data, width, height, x0, x1, y0, y1);
				colCells.push({
					outcome,
					total: detectedNumber,
					row: r,
					col: acceptedColIdx
				});
			}
		}
		if (colCells.length > 0) {
			cells.push(...colCells);
			acceptedColIdx++;
		}
	}
	return cells;
}
async function fileToBase64DataUrl(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Erro ao ler ficheiro."));
		reader.readAsDataURL(file);
	});
}
function parseJsonSafe(raw) {
	const trimmed = raw.trim();
	if (!trimmed || trimmed.startsWith("<")) return null;
	try {
		return JSON.parse(trimmed);
	} catch {
		return null;
	}
}
/**
* Scanner de imagem de Bead Plate Bac Bo para pré-carregar mesas ou prints:
* - Suporta recorte apenas dos resultados anteriores OU print completo da mesa
* - Tenta extração via servidor Vision se disponível (browser/PC), com parse seguro sem nunca quebrar com HTML
* - Fallback imediato para o motor local HSV 2D offline (incluindo recorte automático inferior-esquerdo se necessário).
*/
async function scanBacBoScreenshotImage(file, options) {
	const bitmap = await createImageBitmap(file);
	const canvas = document.createElement("canvas");
	canvas.width = bitmap.width;
	canvas.height = bitmap.height;
	const ctx = canvas.getContext("2d");
	if (!ctx) {
		bitmap.close();
		return {
			cells: [],
			outcomes: [],
			width: bitmap.width,
			height: bitmap.height,
			engine: "hsv-grid"
		};
	}
	ctx.drawImage(bitmap, 0, 0);
	bitmap.close();
	const looksLikeCroppedPlate = canvas.width / Math.max(1, canvas.height) >= 1.9;
	const useFullImage = options?.fullImage ?? looksLikeCroppedPlate;
	const topPct = useFullImage ? 0 : options?.roiTopPct ?? 64;
	const heightPct = useFullImage ? 100 : options?.roiHeightPct ?? 28;
	const topY = Math.max(0, Math.floor(canvas.height * (topPct / 100)));
	const cropH = Math.max(24, Math.min(canvas.height - topY, Math.floor(canvas.height * (heightPct / 100))));
	const imgData = ctx.getImageData(0, topY, canvas.width, cropH);
	if (options?.tryServerVision !== false && typeof window !== "undefined" && !window.location.protocol.startsWith("capacitor")) try {
		let imagePayload;
		if (!useFullImage) {
			const cropCanvas = document.createElement("canvas");
			cropCanvas.width = canvas.width;
			cropCanvas.height = cropH;
			const cropCtx = cropCanvas.getContext("2d");
			if (cropCtx) {
				cropCtx.putImageData(imgData, 0, 0);
				imagePayload = cropCanvas.toDataURL("image/jpeg", .92);
			} else imagePayload = await fileToBase64DataUrl(file);
		} else imagePayload = await fileToBase64DataUrl(file);
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 9e3);
		const res = await fetch("/api/analyze-bacbo-screenshot", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				imageBase64: imagePayload,
				mimeType: file.type || "image/jpeg"
			}),
			signal: controller.signal
		});
		clearTimeout(timer);
		if (res.ok) {
			const json = parseJsonSafe(await res.text());
			if (json && Array.isArray(json.cellsChronological) && json.cellsChronological.length >= 4) {
				const cells = json.cellsChronological.map((c, idx) => ({
					outcome: c.outcome,
					total: typeof c.total === "number" && c.total >= 2 && c.total <= 12 ? c.total : null,
					row: idx % 6,
					col: Math.floor(idx / 6)
				}));
				return {
					cells,
					outcomes: cells.map((c) => c.outcome),
					width: canvas.width,
					height: canvas.height,
					engine: "ai-vision",
					notes: json.notes
				};
			}
		}
	} catch {}
	let cells = scanBacBoBeadPlateCanvasData(imgData.data, imgData.width, imgData.height);
	if (cells.length < 4 && canvas.width >= 200 && canvas.height >= 120) {
		const quadW = Math.floor(canvas.width * .45);
		const quadY = Math.floor(canvas.height * .62);
		const quadH = Math.max(24, canvas.height - quadY - Math.floor(canvas.height * .04));
		if (quadW >= 48 && quadH >= 24) {
			const quadData = ctx.getImageData(0, quadY, quadW, quadH);
			const quadCells = scanBacBoBeadPlateCanvasData(quadData.data, quadData.width, quadData.height);
			if (quadCells.length > cells.length) cells = quadCells;
		}
		if (cells.length < 4 && !useFullImage) {
			const fullData = ctx.getImageData(0, 0, canvas.width, canvas.height);
			const fullCells = scanBacBoBeadPlateCanvasData(fullData.data, fullData.width, fullData.height);
			if (fullCells.length > cells.length) cells = fullCells;
		}
	}
	return {
		cells,
		outcomes: cells.map((c) => c.outcome),
		width: canvas.width,
		height: canvas.height,
		engine: "hsv-grid"
	};
}
/**
* Analisa texto/lote de jogadas anteriores.
* Suporta tanto formato compacto ("P8 B10 T7") quanto formato [NÚMERO, COR] ("8 AZUL, 10 VERMELHO, 7 EMPATE").
*/
function parseBacBoBatchSequence(rawText) {
	const items = [];
	const invalidTokens = [];
	if (!rawText || !rawText.trim()) return {
		items,
		invalidTokens
	};
	const mapColorToken = (tok) => {
		const u = tok.trim().toUpperCase();
		if (u === "P" || u === "J" || u === "AZUL" || u === "PLAYER" || u === "JOGADOR") return "P";
		if (u === "B" || u === "VERMELHO" || u === "BANKER" || u === "BANCA") return "B";
		if (u === "T" || u === "E" || u === "EMPATE" || u === "AMARELO" || u === "TIE") return "T";
		return null;
	};
	const tokens = rawText.trim().split(/[\s,;|\n\r/[\]()]+/).filter(Boolean);
	for (let i = 0; i < tokens.length; i++) {
		const upper = tokens[i].trim().toUpperCase();
		if (/^\d{1,2}$/.test(upper) && i + 1 < tokens.length) {
			const nextColor = mapColorToken(tokens[i + 1]);
			if (nextColor) {
				const num = Number(upper);
				if (Number.isInteger(num) && num >= 2 && num <= 12) {
					items.push({
						outcome: nextColor,
						total: num
					});
					i++;
					continue;
				}
				invalidTokens.push(`${tokens[i]} ${tokens[i + 1]}`);
				i++;
				continue;
			}
		}
		const directColor = mapColorToken(upper);
		if (directColor) {
			let num = null;
			if (i + 1 < tokens.length && /^\d{1,2}$/.test(tokens[i + 1])) {
				const candidate = Number(tokens[i + 1]);
				if (Number.isInteger(candidate) && candidate >= 2 && candidate <= 12) {
					num = candidate;
					i++;
				}
			}
			items.push({
				outcome: directColor,
				total: num
			});
			continue;
		}
		const match = /^([PBTEJ])[:\-]?(\d{1,2})?$/.exec(upper);
		if (!match) {
			invalidTokens.push(tokens[i]);
			continue;
		}
		const letter = match[1];
		const outcome = letter === "P" || letter === "J" ? "P" : letter === "B" ? "B" : "T";
		let total = null;
		if (match[2] !== void 0) {
			const parsedNum = Number(match[2]);
			if (!Number.isInteger(parsedNum) || parsedNum < 2 || parsedNum > 12) {
				invalidTokens.push(tokens[i]);
				continue;
			}
			total = parsedNum;
		}
		items.push({
			outcome,
			total
		});
	}
	return {
		items,
		invalidTokens
	};
}
/**
* Converte uma sequência pré-sessão em registros cronológicos prontos para o motor do Bac Bo.
*/
function buildPreSessionBacBoRounds(items, existingRounds, mode) {
	const running = [...mode === "replace" ? [] : [...existingRounds]];
	const now = Date.now();
	const spacingMs = 2e4;
	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		const ts = (/* @__PURE__ */ new Date(now - (items.length - i) * spacingMs)).toISOString();
		const res = validateAndBuildBacBoRound({
			outcome: item.outcome,
			winningTotal: typeof item.total === "number" && item.total >= 2 && item.total <= 12 ? item.total : null,
			source: "import",
			timestamp: ts,
			skipDuplicateWindow: true
		}, running, null);
		if (res.valid && res.record) running.push(res.record);
	}
	return running;
}
// src/modules/bacbo/bacboTests.ts
function makeRoundsFromSeq(seq, totals) {
	const list = [];
	for (let i = 0; i < seq.length; i++) {
		const o = seq[i];
		const wt = totals && totals[i] !== void 0 ? totals[i] : o === "T" ? 7 : 8;
		const res = validateAndBuildBacBoRound({
			outcome: o,
			playerTotal: o === "P" ? wt ?? 8 : o === "B" ? Math.max(2, (wt ?? 8) - 2) : wt ?? 7,
			bankerTotal: o === "B" ? wt ?? 9 : o === "P" ? Math.max(2, (wt ?? 8) - 2) : wt ?? 7,
			winningTotal: wt,
			source: "manual",
			timestamp: new Date(Date.now() + i * 2e3).toISOString()
		}, list);
		if (res.record) list.push(res.record);
	}
	return list;
}
function runAllBacBoTests() {
	const cases = [];
	try {
		const streaks = analyzeStreaks(makeRoundsFromSeq([
			"B",
			"B",
			"B",
			"P",
			"P",
			"P",
			"P",
			"T",
			"T"
		]));
		const ok = streaks.currentSide === "T" && streaks.currentLength === 2 && streaks.bySide.B.maxHistoricalStreak === 3 && streaks.bySide.P.maxHistoricalStreak === 4 && streaks.bySide.B.byLength[1].endedCount === 1;
		cases.push({
			name: "Corridas (Streaks)",
			passed: ok,
			details: ok ? "Identificou corridas 3x Banker, 4x Player, 2x Tie e encerramento corretamente." : "Falha ao contabilizar corridas."
		});
	} catch (e) {
		cases.push({
			name: "Corridas (Streaks)",
			passed: false,
			details: String(e)
		});
	}
	try {
		const pb = analyzePatterns(makeRoundsFromSeq([
			"P",
			"B",
			"P",
			"B",
			"P",
			"B",
			"P",
			"B"
		])).discoveredPatterns.find((p) => p.id === "pingpong_pb");
		const ok = Boolean(pb && pb.occurrences === 3);
		cases.push({
			name: "Ping-Pong",
			passed: ok,
			details: ok ? `Padrão P-B-P-B detetado com ${pb.occurrences} ocorrências.` : "Falha ao detetar Ping-Pong."
		});
	} catch (e) {
		cases.push({
			name: "Ping-Pong",
			passed: false,
			details: String(e)
		});
	}
	try {
		const twoOne = analyzePatterns(makeRoundsFromSeq([
			"B",
			"B",
			"P",
			"B",
			"B",
			"P",
			"B",
			"B",
			"P"
		])).discoveredPatterns.find((p) => p.id === "2_1_bbp");
		const ok = Boolean(twoOne && twoOne.occurrences >= 2);
		cases.push({
			name: "Padrão 2-1",
			passed: ok,
			details: ok ? `Ciclo B-B-P-B-B-P detetado (${twoOne.occurrences} ocorrências).` : "Falha ao detetar padrão 2-1."
		});
	} catch (e) {
		cases.push({
			name: "Padrão 2-1",
			passed: false,
			details: String(e)
		});
	}
	try {
		const pat = analyzePatterns(makeRoundsFromSeq([
			"P",
			"B",
			"T",
			"T",
			"B"
		], [
			12,
			12,
			2,
			2,
			12
		]));
		const ok = pat.totals.total12Count === 3 && pat.totals.total2Count === 2 && pat.totals.consecutiveEqualTotals >= 2 && pat.totals.alerts.some((a) => a.includes("TOTAL 12")) && pat.totals.alerts.some((a) => a.includes("TOTAL 2"));
		cases.push({
			name: "Padrões de totais",
			passed: ok,
			details: ok ? "Contabilizou repetições de total 2 e total 12 e gerou alertas corretos." : "Falha na análise de totais."
		});
	} catch (e) {
		cases.push({
			name: "Padrões de totais",
			passed: false,
			details: String(e)
		});
	}
	try {
		const ties = analyzeTies(makeRoundsFromSeq(["T", ...Array(22).fill("B")], [12, ...Array(22).fill(8)]));
		const t12 = ties.byTotal.find((x) => x.total === 12);
		const hasDelayAlert = ties.alerts.some((a) => a.code === "DELAYED_20_PLUS");
		const ok = ties.totalTies === 1 && ties.roundsSinceLastTie === 22 && Math.abs(ties.theoreticalTieRatePct - 11.265432098765432) < .01 && Boolean(t12 && t12.count === 1) && hasDelayAlert;
		cases.push({
			name: "Empates",
			passed: ok,
			details: ok ? "Distinção de totais 2..12, referência 11.27% e alerta >20 rodadas validados." : "Falha no módulo de empates."
		});
	} catch (e) {
		cases.push({
			name: "Empates",
			passed: false,
			details: String(e)
		});
	}
	try {
		const validDice = validateAndBuildBacBoRound({
			playerDice: [5, 6],
			bankerDice: [2, 3],
			source: "manual"
		}, []);
		const invalidRange = validateAndBuildBacBoRound({
			outcome: "P",
			winningTotal: 15,
			source: "manual"
		}, []);
		const inconsistent = validateAndBuildBacBoRound({
			outcome: "B",
			playerTotal: 10,
			bankerTotal: 4,
			source: "manual"
		}, []);
		const ok = validDice.valid && validDice.record?.outcome === "P" && validDice.record?.playerTotal === 11 && !invalidRange.valid && !inconsistent.valid;
		cases.push({
			name: "Identificação de resultados",
			passed: ok,
			details: ok ? "Validou dados 1..6, consistência P/B/T e rejeitou totais inválidos/inconsistentes." : "Falha na validação do processador de resultados."
		});
	} catch (e) {
		cases.push({
			name: "Identificação de resultados",
			passed: false,
			details: String(e)
		});
	}
	try {
		const smallRounds = makeRoundsFromSeq([
			"P",
			"B",
			"P",
			"B",
			"P"
		]);
		const smallProbs = computeCalibratedProbabilities(smallRounds, runStrategyEngine(smallRounds));
		const largerRounds = makeRoundsFromSeq(Array.from({ length: 30 }, (_, i) => i % 3 === 0 ? "B" : i % 3 === 1 ? "P" : "B"));
		const largerProbs = computeCalibratedProbabilities(largerRounds, runStrategyEngine(largerRounds));
		const sum = largerProbs.modelEstimate.player + largerProbs.modelEstimate.tie + largerProbs.modelEstimate.banker;
		const ok = smallProbs.statisticalConfidence === "DADOS INSUFICIENTES" && largerProbs.statisticalConfidence !== "DADOS INSUFICIENTES" && Math.abs(sum - 100) <= .2;
		cases.push({
			name: "Cálculo de percentagens",
			passed: ok,
			details: ok ? `Exibiu DADOS INSUFICIENTES (<12) e normalizou modelo calibrado (${sum.toFixed(1)}%).` : "Falha no cálculo de percentagens."
		});
	} catch (e) {
		cases.push({
			name: "Cálculo de percentagens",
			passed: false,
			details: String(e)
		});
	}
	try {
		const r1 = validateAndBuildBacBoRound({
			outcome: "P",
			source: "manual"
		}, [], {
			suggestion: "NONE",
			recommendedBet: "NONE",
			tieHedgeRecommended: false,
			stakeSplitLabel: "Aguardar",
			confidencePct: 0,
			realisticProbPct: 0,
			uncertaintyPct: 24,
			sampleSufficient: false,
			surfStatus: "SEM_SURF",
			surfSide: null,
			surfLength: 0,
			reasons: [],
			activeStrategies: [],
			agreeingStrategies: [],
			totalEvaluatedStrategies: 11,
			probabilities: {
				player: 44.4,
				tie: 11.2,
				banker: 44.4
			},
			detectedPatterns: [],
			streakLabel: "",
			confidenceLabel: "DADOS INSUFICIENTES"
		}).record;
		const r2 = validateAndBuildBacBoRound({
			outcome: "B",
			source: "manual",
			betPlaced: true
		}, [r1], {
			suggestion: "B",
			recommendedBet: "B",
			tieHedgeRecommended: false,
			stakeSplitLabel: "100% Vermelho",
			confidencePct: 68,
			realisticProbPct: 48.2,
			uncertaintyPct: 12,
			sampleSufficient: false,
			surfStatus: "SEM_SURF",
			surfSide: null,
			surfLength: 1,
			reasons: ["Teste"],
			activeStrategies: ["Detector de Surf (Mesma Cor)"],
			agreeingStrategies: ["Detector de Surf (Mesma Cor)"],
			totalEvaluatedStrategies: 11,
			probabilities: {
				player: 42,
				tie: 11,
				banker: 47
			},
			detectedPatterns: ["Ping-Pong"],
			streakLabel: "1x Azul",
			confidenceLabel: "BAIXA"
		}).record;
		const r3 = validateAndBuildBacBoRound({
			outcome: "T",
			source: "manual",
			betPlaced: true
		}, [r1, r2], {
			suggestion: "P",
			recommendedBet: "P",
			tieHedgeRecommended: false,
			stakeSplitLabel: "100% Azul",
			confidencePct: 64,
			realisticProbPct: 47.1,
			uncertaintyPct: 12,
			sampleSufficient: false,
			surfStatus: "SEM_SURF",
			surfSide: null,
			surfLength: 1,
			reasons: ["Teste"],
			activeStrategies: ["Estratégia de Alternância (Ping-Pong)"],
			agreeingStrategies: ["Estratégia de Alternância (Ping-Pong)"],
			totalEvaluatedStrategies: 11,
			probabilities: {
				player: 47,
				tie: 11,
				banker: 42
			},
			detectedPatterns: ["Ping-Pong"],
			streakLabel: "1x Vermelho",
			confidenceLabel: "BAIXA"
		}).record;
		const r4 = validateAndBuildBacBoRound({
			outcome: "T",
			source: "manual",
			betPlaced: true
		}, [
			r1,
			r2,
			r3
		], {
			suggestion: "P",
			recommendedBet: "PT",
			tieHedgeRecommended: true,
			stakeSplitLabel: "80% Azul · 20% Amarelo",
			confidencePct: 71,
			realisticProbPct: 57.5,
			uncertaintyPct: 12,
			sampleSufficient: false,
			surfStatus: "INICIO_SURF",
			surfSide: "P",
			surfLength: 2,
			reasons: ["Cobertura dupla"],
			activeStrategies: ["Cluster & Proteção de Empate (Amarelo)"],
			agreeingStrategies: ["Cluster & Proteção de Empate (Amarelo)"],
			totalEvaluatedStrategies: 11,
			probabilities: {
				player: 45,
				tie: 15,
				banker: 40
			},
			detectedPatterns: ["Surf"],
			streakLabel: "2x Azul",
			confidenceLabel: "MODERADA"
		}).record;
		const stats = computeBacBoStatistics([
			r1,
			r2,
			r3,
			r4
		], []);
		const ok = stats.overall.suggestions === 3 && stats.overall.hits === 2 && stats.overall.misses === 1 && stats.byBetOption.PT.hits === 1 && stats.last5Evaluations.length === 3 && stats.last5Evaluations[2].tieCovered === true && Math.abs(stats.overall.hitRatePct - 66.66) < .2;
		cases.push({
			name: "Acertos, Duplas e Últimas 5",
			passed: ok,
			details: ok ? "Validou NONE ignorado, P puro errado no Tie, Dupla PT certa no Tie (2/3) e barra das 5 últimas." : `Contagem inesperada: ${stats.overall.hits}/${stats.overall.suggestions}.`
		});
		const surfRounds = makeRoundsFromSeq([
			"B",
			"P",
			"P",
			"P",
			"P",
			"B",
			"P",
			"P",
			"P",
			"P"
		]);
		const surfStreaks = analyzeStreaks(surfRounds);
		const surfStrat = runStrategyEngine(surfRounds);
		const surfOk = surfStreaks.surf.status === "SURF_ATIVO" && surfStreaks.surf.side === "P" && surfStreaks.surf.length === 4 && surfStrat.finalSuggestion === "P";
		cases.push({
			name: "Detetor de Surf (Mesma Cor)",
			passed: surfOk,
			details: surfOk ? `Identificou ${surfStreaks.surf.status} em Azul (${surfStreaks.surf.length}x) e sugeriu ${surfStrat.recommendedLabel}.` : `Surf falhou: status=${surfStreaks.surf.status}, sug=${surfStrat.finalSuggestion}.`
		});
	} catch (e) {
		cases.push({
			name: "Acertos, Duplas e Últimas 5",
			passed: false,
			details: String(e)
		});
	}
	try {
		const original = loadRoundsSync();
		saveRounds(makeRoundsFromSeq([
			"P",
			"B",
			"T"
		]));
		const loaded = loadRoundsSync();
		const backup = createBackupPayload(loaded);
		const restored = parseBackupPayload(JSON.stringify(backup));
		saveRounds(original);
		const ok = loaded.length === 3 && restored.length === 3 && restored[0].outcome === "P" && restored[2].outcome === "T";
		cases.push({
			name: "Persistência da base de dados",
			passed: ok,
			details: ok ? "Gravação local, leitura síncrona, cópia de segurança e restauro validados sem perda." : "Falha na persistência local."
		});
	} catch (e) {
		cases.push({
			name: "Persistência da base de dados",
			passed: false,
			details: String(e)
		});
	}
	try {
		const parsed = parseBacBoBatchSequence("P8 B10 T7 J9 E6 P13 INVALID B");
		const builtReplace = buildPreSessionBacBoRounds(parsed.items, [], "replace");
		const builtAppend = buildPreSessionBacBoRounds([{
			outcome: "B",
			total: 11
		}], builtReplace, "append");
		const ok = parsed.items.length === 6 && parsed.invalidTokens.length === 2 && parsed.items[0].outcome === "P" && parsed.items[0].total === 8 && parsed.items[3].outcome === "P" && parsed.items[4].outcome === "T" && builtReplace.length === 6 && builtReplace[0].source === "import" && builtAppend.length === 7 && builtAppend[6].roundNumber === 7 && builtAppend[6].winningTotal === 11;
		cases.push({
			name: "Pré-carregamento em Lote",
			passed: ok,
			details: ok ? "Validou tokens P/B/T/J/E com totais 2..12, rejeitou inválidos e gerou histórico cronológico." : "Falha no parser ou construtor pré-sessão."
		});
	} catch (e) {
		cases.push({
			name: "Pré-carregamento em Lote",
			passed: false,
			details: String(e)
		});
	}
	try {
		const existing = makeRoundsFromSeq([
			"P",
			"B",
			"P",
			"B"
		], [
			8,
			9,
			7,
			10
		]);
		const plateIntake = processNativeBacBoDetection([
			{
				outcome: "T",
				total: 6
			},
			{
				outcome: "B",
				total: -1
			},
			{
				outcome: "P",
				total: 7
			},
			{
				outcome: "B",
				total: 9
			},
			{
				outcome: "P",
				total: 8
			}
		], true, existing);
		const blockIntake = processNativeBacBoDetection([{
			outcome: "P",
			total: 11,
			playerTotal: 11,
			bankerTotal: 4
		}], false, existing);
		const ok = plateIntake.newRecords.length === 1 && plateIntake.newRecords[0].outcome === "T" && plateIntake.newRecords[0].winningTotal === 6 && blockIntake.newRecords.length === 1 && blockIntake.newRecords[0].playerTotal === 11 && blockIntake.newRecords[0].bankerTotal === 4;
		cases.push({
			name: "Reconciliação Nativa Bac Bo",
			passed: ok,
			details: ok ? "Alinhou grelha parcial mesmo com célula sem dígito e registou Jogador vs Banca 11×4." : `Falha na reconciliação nativa (plate=${plateIntake.newRecords.length}, block=${blockIntake.newRecords.length}).`
		});
	} catch (e) {
		cases.push({
			name: "Reconciliação Nativa Bac Bo",
			passed: false,
			details: String(e)
		});
	}
	try {
		const w = 160;
		const h = 140;
		const buf = /* @__PURE__ */ new Uint8ClampedArray(89600);
		for (let i = 0; i < 22400; i++) {
			buf[i * 4] = 148;
			buf[i * 4 + 1] = 113;
			buf[i * 4 + 2] = 62;
			buf[i * 4 + 3] = 255;
		}
		for (let y = 10; y < 130; y++) for (let x = 12; x < 148; x++) {
			const idx = (y * w + x) * 4;
			buf[idx] = 250;
			buf[idx + 1] = 250;
			buf[idx + 2] = 250;
		}
		const gridExpected = [
			[
				"P",
				"B",
				"T",
				"P",
				"B",
				"P"
			],
			[
				"B",
				"P",
				"B",
				"T",
				"P",
				"B"
			],
			[
				"T",
				"T",
				"P",
				"B",
				"B",
				"P"
			]
		];
		for (let col = 0; col < 3; col++) {
			const cx = 24 + col * 22;
			for (let row = 0; row < 6; row++) {
				const cy = 20 + row * 20;
				const out = gridExpected[col][row];
				const rgb = out === "P" ? [
					42,
					98,
					201
				] : out === "B" ? [
					196,
					52,
					42
				] : [
					200,
					155,
					58
				];
				for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) if (dx * dx + dy * dy <= 49) {
					const px = cx + dx;
					const idx = ((cy + dy) * w + px) * 4;
					const isDigit = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
					buf[idx] = isDigit ? 255 : rgb[0];
					buf[idx + 1] = isDigit ? 255 : rgb[1];
					buf[idx + 2] = isDigit ? 255 : rgb[2];
				}
			}
		}
		const scanned = scanBacBoBeadPlateCanvasData(buf, w, h);
		const flatExpected = gridExpected.flat();
		const borderCheck = classifyBacBoPixelHsv(148, 113, 62);
		const tieCheck = classifyBacBoPixelHsv(200, 155, 58);
		const ok = scanned.length === 18 && scanned.every((c, idx) => c.outcome === flatExpected[idx]) && borderCheck === null && tieCheck === "T";
		cases.push({
			name: "Detetor Bead Plate HSV 2D",
			passed: ok,
			details: ok ? `Detetou exatamente 18/18 células em ordem cronológica ignorando borda castanha e colunas vazias (tieCheck=${tieCheck}, border=${String(borderCheck)}).` : `Esperado 18 células exatas + rejeição do feltro castanho, obtido ${scanned.length}: ${scanned.map((s) => s.outcome).join("")} (border=${String(borderCheck)}, tie=${String(tieCheck)})`
		});
	} catch (e) {
		cases.push({
			name: "Detetor Bead Plate HSV 2D",
			passed: false,
			details: String(e)
		});
	}
	try {
		const sniperEval = BACBO_STRATEGIES.find((s) => s.id === "sniper_2x2x2");
		const escEval = BACBO_STRATEGIES.find((s) => s.id === "escadinha_3_2_1");
		const sniperRounds = makeRoundsFromSeq([
			"B",
			"B",
			"P",
			"P",
			"B"
		]);
		const sniperSig = sniperEval.evaluate(sniperRounds);
		const escRounds = makeRoundsFromSeq([
			"B",
			"B",
			"B",
			"P",
			"P",
			"B"
		]);
		const escSig = escEval.evaluate(escRounds);
		const escTieInvalid = makeRoundsFromSeq([
			"B",
			"B",
			"T",
			"P",
			"P",
			"B"
		]);
		const escTieSig = escEval.evaluate(escTieInvalid);
		const ok = sniperSig.active && sniperSig.suggestion === "B" && escSig.active && escSig.suggestion === "P" && !escTieSig.active;
		cases.push({
			name: "Sniper 2x2x2 & Escadinha 3-2-1",
			passed: ok,
			details: ok ? "Validou Sniper B-B-P-P-B -> B, Escadinha B-B-B-P-P-B -> P e anulação por Empate." : `Falha Sniper/Escadinha (sniper=${sniperSig.suggestion}, esc=${escSig.suggestion}).`
		});
	} catch (e) {
		cases.push({
			name: "Sniper 2x2x2 & Escadinha 3-2-1",
			passed: false,
			details: String(e)
		});
	}
	try {
		const sixRounds = makeRoundsFromSeq([
			"B",
			"P",
			"P",
			"P",
			"P",
			"P",
			"P"
		]);
		const sixStreaks = analyzeStreaks(sixRounds);
		const sixReport = runStrategyEngine(sixRounds, { corteMinimoPct: 50 });
		const tiePauseStreaks = analyzeStreaks(makeRoundsFromSeq([
			"B",
			"P",
			"P",
			"P",
			"T"
		]));
		const ok = sixStreaks.surf.status === "BLOQUEADO_6_MAIS" && sixStreaks.surf.blockedBySixRule && sixReport.finalSuggestion === "NONE" && sixReport.statusLabel === "BLOQUEADO (SURF 6+)" && tiePauseStreaks.surf.status === "PAUSA_EMPATE" && tiePauseStreaks.surf.tiePaused;
		cases.push({
			name: "Bloqueio Surf 6+ & Pausa Empate",
			passed: ok,
			details: ok ? "Bloqueou entradas na 6ª casa seguida (SURF 6+) e pausou após Empate em Surf." : `Falha Surf 6+/Pausa (status6=${sixReport.statusLabel}, pause=${tiePauseStreaks.surf.status}).`
		});
	} catch (e) {
		cases.push({
			name: "Bloqueio Surf 6+ & Pausa Empate",
			passed: false,
			details: String(e)
		});
	}
	try {
		const vertEval = BACBO_STRATEGIES.find((s) => s.id === "vertical_equal_numbers");
		const oppEval = BACBO_STRATEGIES.find((s) => s.id === "opposite_color_equal_numbers");
		const vertRounds = makeRoundsFromSeq(["P", "P"], [9, 9]);
		const vertSig = vertEval.evaluate(vertRounds);
		const oppRounds = makeRoundsFromSeq(["P", "B"], [8, 8]);
		const oppSig = oppEval.evaluate(oppRounds);
		const textParsed = parseBacBoBatchSequence("8 AZUL, 10 VERMELHO, 7 EMPATE");
		const ok = vertSig.active && vertSig.suggestion === "P" && oppSig.active && oppSig.suggestion === "P" && textParsed.items.length === 3 && textParsed.items[0].outcome === "P" && textParsed.items[0].total === 8 && textParsed.items[1].outcome === "B" && textParsed.items[1].total === 10 && textParsed.items[2].outcome === "T" && textParsed.items[2].total === 7;
		cases.push({
			name: "Números 2–12 Vertical/Oposto & Parser",
			passed: ok,
			details: ok ? "Validou leitura vertical (9P-9P), cores opostas (8P-8B -> P) e formato \"8 AZUL / 10 VERMELHO / 7 EMPATE\"." : `Falha números 2–12 (vert=${vertSig.suggestion}, opp=${oppSig.suggestion}, parsed=${textParsed.items.length}).`
		});
	} catch (e) {
		cases.push({
			name: "Números 2–12 Vertical/Oposto & Parser",
			passed: false,
			details: String(e)
		});
	}
	try {
		const cfg = {
			...DEFAULT_BANKROLL_CONFIG,
			bancaInicial: 1e3,
			bancaAtual: 1e3,
			stakePct: 5,
			tieProtectionPct: 10
		};
		const deltaTie7 = computeRoundBankrollDelta(cfg, "PT", "T", 7);
		const deltaTie12 = computeRoundBankrollDelta(cfg, "PT", "T", 12);
		const sniperSeq = makeRoundsFromSeq([
			"B",
			"B",
			"P",
			"P",
			"B"
		]);
		const highCut = runStrategyEngine(sniperSeq, { corteMinimoPct: 84 });
		const stdCut = runStrategyEngine(sniperSeq, { corteMinimoPct: 58 });
		const ok = Math.abs(deltaTie7 - 15) < .01 && Math.abs(deltaTie12 - 435) < .01 && highCut.finalSuggestion === "NONE" && highCut.statusLabel === "CORTE ABAIXO DO MÍNIMO" && stdCut.finalSuggestion === "B";
		cases.push({
			name: "Banca 10% Empate (90% + 4x/88x) & Corte",
			passed: ok,
			details: ok ? `Retorno líquido validado (Tie7=+${deltaTie7}, Tie12=+${deltaTie12}) e corte mínimo respeitado.` : `Falha banca/corte (tie7=${deltaTie7}, tie12=${deltaTie12}, status=${highCut.statusLabel}).`
		});
	} catch (e) {
		cases.push({
			name: "Banca 10% Empate (90% + 4x/88x) & Corte",
			passed: false,
			details: String(e)
		});
	}
	try {
		const prevMem = loadPersistentMemorySync();
		let mem = createEmptyPersistentMemory();
		const rList = makeRoundsFromSeq(["P", "B"], [8, 10]);
		mem = updatePersistentMemoryWithRound(mem, rList[0], null);
		mem = updatePersistentMemoryWithRound(mem, rList[1], rList[0]);
		mem = incrementPersistentSessionCount(mem);
		const reloaded = loadPersistentMemorySync();
		const ok = reloaded.totalLearnedRounds === 2 && reloaded.sessionsCount === 2 && reloaded.numberColorCounts["8_P"] === 1 && reloaded.numberColorTransitions["8_P"]?.B === 1;
		if (prevMem.totalLearnedRounds === 0 && prevMem.sessionsCount === 1) clearPersistentMemory();
		else savePersistentMemory(prevMem);
		cases.push({
			name: "Memória Contínua Global",
			passed: ok,
			details: ok ? "Acumulou transições [8 AZUL -> VERMELHO] e manteve histórico após incremento de sessão." : "Falha ao persistir transições na memória global."
		});
	} catch (e) {
		cases.push({
			name: "Memória Contínua Global",
			passed: false,
			details: String(e)
		});
	}
	try {
		const baseImported = buildPreSessionBacBoRounds(Array.from({ length: 40 }, (_, idx) => ({
			outcome: idx % 5 === 0 ? "B" : idx % 7 === 0 ? "T" : "P",
			total: 8
		})), [], "replace");
		const preSnap = analyzeBacBoEngine(baseImported).currentSnapshot;
		const bet1 = validateAndBuildBacBoRound({
			outcome: preSnap.suggestion === "B" ? "B" : "P",
			source: "manual",
			betPlaced: true
		}, baseImported, {
			...preSnap,
			recommendedBet: "P",
			suggestion: "P"
		}).record;
		const bet2 = validateAndBuildBacBoRound({
			outcome: "B",
			source: "manual",
			betPlaced: true
		}, [...baseImported, bet1], {
			...preSnap,
			recommendedBet: "P",
			suggestion: "P"
		}).record;
		const observedOnly = validateAndBuildBacBoRound({
			outcome: "P",
			source: "manual",
			betPlaced: false
		}, [
			...baseImported,
			bet1,
			bet2
		], {
			...preSnap,
			recommendedBet: "B",
			suggestion: "B"
		}).record;
		const fullEngine = analyzeBacBoEngine([
			...baseImported,
			bet1,
			bet2,
			observedOnly
		]);
		const ok = fullEngine.statistics.importedCount === 40 && fullEngine.statistics.liveCount === 3 && fullEngine.statistics.placedBets.suggestions === 2 && fullEngine.statistics.overall.suggestions === 3 && fullEngine.statistics.last5Evaluations.length === 3 && fullEngine.statistics.historicalBacktest.suggestions > 0;
		cases.push({
			name: "Separação Histórico vs Apostas Reais",
			passed: ok,
			details: ok ? `40 importadas isoladas em Backtest (${fullEngine.statistics.historicalBacktest.suggestions} sim.) · exatamente ${fullEngine.statistics.placedBets.suggestions} apostas reais e ${fullEngine.statistics.overall.suggestions} previsões ao vivo.` : `Mistura detetada: placed=${fullEngine.statistics.placedBets.suggestions}, overall=${fullEngine.statistics.overall.suggestions}, last5=${fullEngine.statistics.last5Evaluations.length}.`
		});
	} catch (e) {
		cases.push({
			name: "Separação Histórico vs Apostas Reais",
			passed: false,
			details: String(e)
		});
	}
	try {
		const smallEng = analyzeBacBoEngine(makeRoundsFromSeq([
			"P",
			"P",
			"B",
			"P",
			"P",
			"B",
			"P",
			"P"
		]));
		const mediumEng = analyzeBacBoEngine(makeRoundsFromSeq(Array.from({ length: 24 }, (_, i) => i % 4 === 0 ? "B" : "P")));
		const ok = !smallEng.strategies.sampleSufficient && smallEng.strategies.realisticProbPct < 70 && smallEng.strategies.uncertaintyPct >= 10 && mediumEng.strategies.realisticProbPct < 70;
		cases.push({
			name: "Probabilidades Realistas & Margem",
			passed: ok,
			details: ok ? `Amostra n=8 marcada como insuficiente (${smallEng.strategies.realisticProbPct.toFixed(1)}% ±${smallEng.strategies.uncertaintyPct}%); n=24 sem OOS >=68% bloqueado abaixo de 70% (${mediumEng.strategies.realisticProbPct.toFixed(1)}%).` : `Inflação detetada: n8=${smallEng.strategies.realisticProbPct}, n24=${mediumEng.strategies.realisticProbPct}.`
		});
	} catch (e) {
		cases.push({
			name: "Probabilidades Realistas & Margem",
			passed: false,
			details: String(e)
		});
	}
	try {
		const eng = analyzeBacBoEngine(makeRoundsFromSeq([
			"B",
			"P",
			"B",
			"P",
			"B",
			"P",
			"B",
			"P",
			"P",
			"B"
		], [
			7,
			9,
			6,
			10,
			5,
			9,
			6,
			10,
			8,
			8
		]), null, {
			corteMinimoPct: 55,
			tieProtectionPct: 10
		});
		const ok = (eng.strategies.recommendedBet === "PT" || eng.strategies.recommendedBet === "BT") && eng.strategies.dualBetRisk !== null && eng.strategies.chessScenarios.length === 6 && (eng.strategies.dualBetRisk?.winProbPct ?? 0) > 50 && (eng.strategies.dualBetRisk?.netOnTieCoverMax ?? 0) > 0;
		cases.push({
			name: "Apostas Duplas & Cenários Xadrez",
			passed: ok,
			details: ok ? `Recuperou dupla ${eng.strategies.recommendedBet} (${eng.strategies.dualBetRisk?.winProbPct.toFixed(1)}% cobertura) com ${eng.strategies.chessScenarios.length} cenários avaliados.` : `Falha dupla/xadrez: bet=${eng.strategies.recommendedBet}, scenarios=${eng.strategies.chessScenarios.length}.`
		});
	} catch (e) {
		cases.push({
			name: "Apostas Duplas & Cenários Xadrez",
			passed: false,
			details: String(e)
		});
	}
	try {
		const liveRounds = [...makeRoundsFromSeq([
			"P",
			"B",
			"P",
			"B"
		])];
		const rTieMiss = validateAndBuildBacBoRound({
			outcome: "T",
			winningTotal: 7,
			source: "manual",
			betPlaced: true
		}, liveRounds, {
			suggestion: "P",
			recommendedBet: "P",
			tieHedgeRecommended: false,
			stakeSplitLabel: "Azul",
			confidencePct: 66,
			realisticProbPct: 63,
			uncertaintyPct: 12,
			sampleSufficient: false,
			surfStatus: "SURF_ATIVO",
			surfSide: "P",
			surfLength: 3,
			reasons: [],
			activeStrategies: [],
			agreeingStrategies: [],
			totalEvaluatedStrategies: 11,
			probabilities: {
				player: 46,
				tie: 11,
				banker: 43
			},
			detectedPatterns: [],
			streakLabel: "3x Azul",
			confidenceLabel: "BAIXA"
		}).record;
		liveRounds.push(rTieMiss);
		const learning = runLearningEngine(liveRounds, runStrategyEngine(liveRounds));
		const ok = learning.brierScore !== null && learning.brierScore > .3 && learning.recentAuditLog.length === 1 && learning.topFailureCauses.some((c) => c.cause.includes("Empate"));
		cases.push({
			name: "Auditoria Brier & Causas de Erro",
			passed: ok,
			details: ok ? `Brier Score=${learning.brierScore?.toFixed(4)} e causa classificada ("${learning.topFailureCauses[0]?.cause}").` : `Falha Brier/Auditoria: brier=${learning.brierScore}, log=${learning.recentAuditLog.length}.`
		});
	} catch (e) {
		cases.push({
			name: "Auditoria Brier & Causas de Erro",
			passed: false,
			details: String(e)
		});
	}
	try {
		const bw = 36;
		const bh = 36;
		const digitBuf = /* @__PURE__ */ new Uint8ClampedArray(5184);
		for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
			const idx = (y * bw + x) * 4;
			digitBuf[idx] = 42;
			digitBuf[idx + 1] = 98;
			digitBuf[idx + 2] = 201;
			digitBuf[idx + 3] = 255;
		}
		const eightPattern = [
			"01110",
			"10001",
			"10001",
			"01110",
			"10001",
			"10001",
			"01110"
		];
		for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (eightPattern[gy][gx] === "1") for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
			const px = 10 + gx * 3 + dx;
			const idx = ((7 + gy * 3 + dy) * bw + px) * 4;
			digitBuf[idx] = 255;
			digitBuf[idx + 1] = 255;
			digitBuf[idx + 2] = 255;
		}
		const recognizedEight = recognizeBeadBallNumber(digitBuf, bw, bh, 2, 33, 2, 33);
		const perfEng = analyzeBacBoEngine(makeRoundsFromSeq(Array.from({ length: 250 }, (_, i) => i % 9 === 0 ? "T" : i % 2 === 0 ? "P" : "B"), Array.from({ length: 250 }, (_, i) => 4 + i % 8)));
		const ok = recognizedEight === 8 && perfEng.analysisDurationMs < 200;
		cases.push({
			name: "Leitor Offline 2–12 & Velocidade",
			passed: ok,
			details: ok ? `Reconheceu dígito branco 8 (${recognizedEight}) e analisou 250 rodadas em ${perfEng.analysisDurationMs.toFixed(1)} ms.` : `Falha dígito/velocidade: digit=${recognizedEight}, time=${perfEng.analysisDurationMs}ms.`
		});
	} catch (e) {
		cases.push({
			name: "Leitor Offline 2–12 & Velocidade",
			passed: false,
			details: String(e)
		});
	}
	const passed = cases.filter((c) => c.passed).length;
	return {
		executedAt: (/* @__PURE__ */ new Date()).toLocaleTimeString("pt-PT", { hour12: false }),
		total: cases.length,
		passed,
		failed: cases.length - passed,
		cases
	};
}
// src/modules/bacbo/index.ts
function analyzeBacBoEngine(rounds, previousProbs, options) {
	const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
	const beadPlate = buildBeadPlate(rounds);
	const streaks = analyzeStreaks(rounds);
	const patterns = analyzePatterns(rounds);
	const ties = analyzeTies(rounds);
	const detailedStrategies = runStrategyEngineDetailed(rounds, options);
	const strategies = detailedStrategies.report;
	const learning = runLearningEngine(rounds, strategies, detailedStrategies.roundEvaluations, detailedStrategies.calibrationDampingFactor);
	const statistics = computeBacBoStatistics(rounds, strategies.strategies, detailedStrategies.roundEvaluations);
	const probabilities = computeCalibratedProbabilities(rounds, strategies, previousProbs);
	const streakLabel = streaks.currentSide ? `${streaks.currentLength}x ${streaks.currentSide === "P" ? "Azul" : streaks.currentSide === "B" ? "Vermelho" : "Amarelo"}` : "Nenhuma";
	const currentSnapshot = {
		suggestion: strategies.finalSuggestion,
		recommendedBet: strategies.recommendedBet,
		tieHedgeRecommended: strategies.tieHedgeActive,
		stakeSplitLabel: strategies.stakeSplitLabel,
		confidencePct: strategies.confidencePct,
		realisticProbPct: strategies.realisticProbPct,
		uncertaintyPct: strategies.uncertaintyPct,
		sampleSufficient: strategies.sampleSufficient,
		surfStatus: streaks.surf.status,
		surfSide: streaks.surf.side,
		surfLength: streaks.surf.length,
		reasons: strategies.reasons,
		activeStrategies: strategies.strategies.filter((s) => s.currentSignal.active).map((s) => s.name),
		agreeingStrategies: strategies.agreeingNames,
		totalEvaluatedStrategies: strategies.totalStrategies,
		probabilities: {
			player: probabilities.modelEstimate.player,
			tie: probabilities.modelEstimate.tie,
			banker: probabilities.modelEstimate.banker
		},
		detectedPatterns: strategies.strategies.filter((s) => s.currentSignal.active).map((s) => s.currentSignal.patternTag),
		streakLabel,
		confidenceLabel: probabilities.statisticalConfidence,
		galeAdvice: strategies.galeAdvice,
		flipHandAlert: strategies.flipHandAlert,
		dualBetRisk: strategies.dualBetRisk
	};
	const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
	const analysisDurationMs = Number(Math.max(.01, t1 - t0).toFixed(2));
	return {
		totalRounds: rounds.length,
		lastOutcome: rounds.length > 0 ? rounds[rounds.length - 1].outcome : null,
		beadPlate,
		streaks,
		patterns,
		ties,
		strategies,
		learning,
		statistics,
		probabilities,
		currentSnapshot,
		analysisDurationMs
	};
}
// node_modules/react/cjs/react-jsx-runtime.production.js
/**
* @license React
* react-jsx-runtime.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_jsx_runtime_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	function jsxProd(type, config, maybeKey) {
		var key = null;
		void 0 !== maybeKey && (key = "" + maybeKey);
		void 0 !== config.key && (key = "" + config.key);
		if ("key" in config) {
			maybeKey = {};
			for (var propName in config) "key" !== propName && (maybeKey[propName] = config[propName]);
		} else maybeKey = config;
		config = maybeKey.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== config ? config : null,
			props: maybeKey
		};
	}
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.jsx = jsxProd;
	exports.jsxs = jsxProd;
}));
// src/components/BacBoDashboard.tsx
var import_jsx_runtime = (/* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_jsx_runtime_production();
})))();
function outcomeStyle(outcome) {
	if (outcome === "P") return {
		bg: "bg-blue-600 border-blue-400",
		soft: "bg-blue-500/15 border-blue-500/40 text-blue-300",
		text: "text-blue-400",
		bar: "bg-blue-500"
	};
	if (outcome === "B") return {
		bg: "bg-[#B91C1C] border-red-400",
		soft: "bg-red-500/15 border-red-500/40 text-red-300",
		text: "text-red-400",
		bar: "bg-red-500"
	};
	if (outcome === "T") return {
		bg: "bg-amber-600 border-amber-400",
		soft: "bg-amber-500/15 border-amber-500/40 text-amber-300",
		text: "text-amber-300",
		bar: "bg-amber-400"
	};
	return {
		bg: "bg-slate-800 border-slate-700",
		soft: "bg-slate-800/70 border-slate-700 text-slate-300",
		text: "text-slate-300",
		bar: "bg-slate-600"
	};
}
function betOptionStyle(bet) {
	if (bet === "P") return {
		panel: "border-blue-500/50 bg-blue-950/20",
		badge: "border-blue-400/60 bg-blue-600 text-white",
		text: "text-blue-300"
	};
	if (bet === "B") return {
		panel: "border-red-500/50 bg-red-950/20",
		badge: "border-red-400/60 bg-[#B91C1C] text-white",
		text: "text-red-300"
	};
	if (bet === "T") return {
		panel: "border-amber-500/50 bg-amber-950/20",
		badge: "border-amber-400/60 bg-amber-600 text-white",
		text: "text-amber-300"
	};
	if (bet === "PT") return {
		panel: "border-blue-500/45 bg-gradient-to-r from-blue-950/25 via-[#131924] to-amber-950/20",
		badge: "border-amber-400/60 bg-gradient-to-r from-blue-600 to-amber-600 text-white",
		text: "text-blue-200"
	};
	if (bet === "BT") return {
		panel: "border-red-500/45 bg-gradient-to-r from-red-950/25 via-[#131924] to-amber-950/20",
		badge: "border-amber-400/60 bg-gradient-to-r from-[#B91C1C] to-amber-600 text-white",
		text: "text-red-200"
	};
	return {
		panel: "border-slate-800 bg-[#131924]",
		badge: "border-slate-700 bg-slate-800 text-slate-300",
		text: "text-slate-300"
	};
}
var BacBoDashboard = ({ activeTab, rounds, sessionCount, baseCount, analysis, roiTopPct, roiHeightPct, lastLiveResultAt = null, cycleNowMs, scanDebug, showPreloadPanel, onTogglePreloadPanel, onAddRound, onUndoLast, onImportRounds, onResetAll, onResetSessionOnly, onLoadSample, persistentMemory, onClearPersistentMemory, bankrollConfig, onChangeBankrollConfig, bacboScanMode = "auto", onChangeBacBoScanMode }) => {
	const [selectedWinningNum, setSelectedWinningNum] = (0, import_react.useState)(null);
	const [countAsPlacedBet, setCountAsPlacedBet] = (0, import_react.useState)(true);
	const [quickCommandInput, setQuickCommandInput] = (0, import_react.useState)("");
	const [showBankrollPanel, setShowBankrollPanel] = (0, import_react.useState)(false);
	const [copiedPromptMsg, setCopiedPromptMsg] = (0, import_react.useState)(false);
	const [confirmClearMemory, setConfirmClearMemory] = (0, import_react.useState)(false);
	const [showTotalsForm, setShowTotalsForm] = (0, import_react.useState)(false);
	const [pTotalInput, setPTotalInput] = (0, import_react.useState)("");
	const [bTotalInput, setBTotalInput] = (0, import_react.useState)("");
	const [pDice1, setPDice1] = (0, import_react.useState)("");
	const [pDice2, setPDice2] = (0, import_react.useState)("");
	const [bDice1, setBDice1] = (0, import_react.useState)("");
	const [bDice2, setBDice2] = (0, import_react.useState)("");
	const [inputError, setInputError] = (0, import_react.useState)(null);
	const [ocrImageMsg, setOcrImageMsg] = (0, import_react.useState)(null);
	const [testReport, setTestReport] = (0, import_react.useState)(null);
	const [confirmReset, setConfirmReset] = (0, import_react.useState)(false);
	const [preloadTab, setPreloadTab] = (0, import_react.useState)("image");
	const [cropIsPlateOnly, setCropIsPlateOnly] = (0, import_react.useState)(true);
	const [isScanningPlateImage, setIsScanningPlateImage] = (0, import_react.useState)(false);
	const [stagedItems, setStagedItems] = (0, import_react.useState)([]);
	const [stagedEngineInfo, setStagedEngineInfo] = (0, import_react.useState)(null);
	const [batchInputText, setBatchInputText] = (0, import_react.useState)("");
	const [batchQuickTotal, setBatchQuickTotal] = (0, import_react.useState)("");
	const [selectedStageIdx, setSelectedStageIdx] = (0, import_react.useState)(null);
	const [dateFrom, setDateFrom] = (0, import_react.useState)("");
	const [dateTo, setDateTo] = (0, import_react.useState)("");
	const [outcomeFilter, setOutcomeFilter] = (0, import_react.useState)("ALL");
	const [patternQuery, setPatternQuery] = (0, import_react.useState)("");
	const backupInputRef = (0, import_react.useRef)(null);
	const screenshotInputRef = (0, import_react.useRef)(null);
	const handleQuickOutcome = (outcome) => {
		setInputError(null);
		const pt = pTotalInput.trim() ? Number(pTotalInput.trim()) : null;
		const bt = bTotalInput.trim() ? Number(bTotalInput.trim()) : null;
		const res = onAddRound({
			outcome,
			playerTotal: pt,
			bankerTotal: bt,
			winningTotal: pt !== null && bt !== null ? outcome === "P" ? pt : outcome === "B" ? bt : pt : pt ?? bt ?? selectedWinningNum ?? null,
			playerDice: pDice1.trim() && pDice2.trim() ? [Number(pDice1), Number(pDice2)] : null,
			bankerDice: bDice1.trim() && bDice2.trim() ? [Number(bDice1), Number(bDice2)] : null,
			source: "manual",
			betPlaced: countAsPlacedBet && strategies.recommendedBet !== "NONE"
		});
		if (!res.valid) {
			setInputError(res.reason ?? "Dados inválidos.");
			return;
		}
		setSelectedWinningNum(null);
		setPTotalInput("");
		setBTotalInput("");
		setPDice1("");
		setPDice2("");
		setBDice1("");
		setBDice2("");
	};
	const handleQuickCommandSubmit = (e) => {
		e.preventDefault();
		setInputError(null);
		const trimmed = quickCommandInput.trim();
		if (!trimmed) return;
		if (trimmed.toUpperCase().includes("ZERAR")) {
			onResetSessionOnly();
			setQuickCommandInput("");
			return;
		}
		const parsed = parseBacBoBatchSequence(trimmed);
		if (parsed.items.length === 0) {
			setInputError("Formato inválido. Use ex: \"8 AZUL\", \"10 VERMELHO\", \"7 EMPATE\" ou P8 B10 T7.");
			return;
		}
		if (parsed.items.length === 1) {
			const item = parsed.items[0];
			const res = onAddRound({
				outcome: item.outcome,
				winningTotal: item.total ?? selectedWinningNum ?? null,
				source: "manual",
				betPlaced: countAsPlacedBet && strategies.recommendedBet !== "NONE"
			});
			if (!res.valid) {
				setInputError(res.reason ?? "Dados inválidos.");
				return;
			}
			setSelectedWinningNum(null);
			setQuickCommandInput("");
			return;
		}
		onImportRounds(buildPreSessionBacBoRounds(parsed.items, rounds, "append"), { replace: false });
		setQuickCommandInput("");
	};
	const handleTotalsSubmit = (e) => {
		e.preventDefault();
		setInputError(null);
		const pDice = pDice1.trim() && pDice2.trim() ? [Number(pDice1), Number(pDice2)] : null;
		const bDice = bDice1.trim() && bDice2.trim() ? [Number(bDice1), Number(bDice2)] : null;
		const pt = pDice ? pDice[0] + pDice[1] : pTotalInput.trim() ? Number(pTotalInput) : null;
		const bt = bDice ? bDice[0] + bDice[1] : bTotalInput.trim() ? Number(bTotalInput) : null;
		if (pt === null || bt === null) {
			setInputError("Informe os totais ou dados dos dois lados, ou toque nos botões Azul / Amarelo / Vermelho.");
			return;
		}
		const res = onAddRound({
			playerTotal: pt,
			bankerTotal: bt,
			playerDice: pDice,
			bankerDice: bDice,
			source: "manual",
			betPlaced: countAsPlacedBet && strategies.recommendedBet !== "NONE"
		});
		if (!res.valid) {
			setInputError(res.reason ?? "Totais inválidos.");
			return;
		}
		setPTotalInput("");
		setBTotalInput("");
		setPDice1("");
		setPDice2("");
		setBDice1("");
		setBDice2("");
	};
	const handleScanScreenshot = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		onTogglePreloadPanel(true);
		setPreloadTab("image");
		setIsScanningPlateImage(true);
		setSelectedStageIdx(null);
		setOcrImageMsg("A analisar print dos resultados anteriores (Bead Plate)...");
		try {
			const scan = await scanBacBoScreenshotImage(file, {
				fullImage: cropIsPlateOnly,
				roiTopPct: roiTopPct === 4 && roiHeightPct === 7 || roiTopPct === 40 && roiHeightPct === 36 || roiTopPct === 34 && roiHeightPct === 40 ? 64 : roiTopPct,
				roiHeightPct: roiTopPct === 4 && roiHeightPct === 7 || roiTopPct === 40 && roiHeightPct === 36 || roiTopPct === 34 && roiHeightPct === 40 ? 28 : roiHeightPct
			});
			if (scan.cells.length === 0) {
				setStagedItems([]);
				setStagedEngineInfo(null);
				setOcrImageMsg("Nenhuma bola Azul, Vermelha ou Amarela detetada. Tente alternar entre \"Print Só dos Resultados\" e \"Print da Tela Inteira\" ou usar Sequência / Lote.");
				return;
			}
			const mapped = scan.cells.map((c) => ({
				outcome: c.outcome,
				total: c.total
			}));
			setStagedItems(mapped);
			const pCnt = mapped.filter((m) => m.outcome === "P").length;
			const bCnt = mapped.filter((m) => m.outcome === "B").length;
			const tCnt = mapped.filter((m) => m.outcome === "T").length;
			const engineLabel = scan.engine === "ai-vision" ? "Leitura Vision (IA)" : "Scanner HSV 2D Offline";
			setStagedEngineInfo(`${mapped.length} jogadas detetadas (${pCnt} Azul · ${bCnt} Vermelho · ${tCnt} Amarelo) · ${engineLabel}`);
			setOcrImageMsg(`Pré-visualização pronta: ${mapped.length} resultados lidos. Confira se todas as bolas estão certas e clique em "Carregar na Mesa".`);
		} catch {
			setOcrImageMsg("Falha ao processar a imagem selecionada.");
		} finally {
			setIsScanningPlateImage(false);
		}
	};
	const handleBatchTextChange = (text) => {
		setBatchInputText(text);
		const parsed = parseBacBoBatchSequence(text);
		setStagedItems(parsed.items);
		setSelectedStageIdx(null);
		if (parsed.items.length > 0) {
			const pCnt = parsed.items.filter((m) => m.outcome === "P").length;
			const bCnt = parsed.items.filter((m) => m.outcome === "B").length;
			const tCnt = parsed.items.filter((m) => m.outcome === "T").length;
			const invMsg = parsed.invalidTokens.length > 0 ? ` · Ignorados: ${parsed.invalidTokens.slice(0, 4).join(", ")}` : "";
			setStagedEngineInfo(`Lote manual: ${parsed.items.length} jogadas (${pCnt} Azul · ${bCnt} Vermelho · ${tCnt} Amarelo)${invMsg}`);
		} else setStagedEngineInfo(null);
	};
	const handleAppendQuickStaged = (outcome) => {
		const trimmedTot = batchQuickTotal.trim();
		let validTot = null;
		if (trimmedTot) {
			const n = Number(trimmedTot);
			if (Number.isInteger(n) && n >= 2 && n <= 12) validTot = n;
		}
		const token = validTot !== null ? `${outcome}${validTot}` : outcome;
		const nextText = batchInputText.trim() ? `${batchInputText.trim()} ${token}` : token;
		setBatchInputText(nextText);
		const nextItems = [...stagedItems, {
			outcome,
			total: validTot
		}];
		setStagedItems(nextItems);
		setBatchQuickTotal("");
		const pCnt = nextItems.filter((m) => m.outcome === "P").length;
		const bCnt = nextItems.filter((m) => m.outcome === "B").length;
		const tCnt = nextItems.filter((m) => m.outcome === "T").length;
		setStagedEngineInfo(`Sequência preparada: ${nextItems.length} jogadas (${pCnt} Azul · ${bCnt} Vermelho · ${tCnt} Amarelo)`);
	};
	const handleCycleStagedOutcome = (idx) => {
		setStagedItems((prev) => prev.map((item, i) => {
			if (i !== idx) return item;
			const nextOut = item.outcome === "P" ? "B" : item.outcome === "B" ? "T" : "P";
			return {
				...item,
				outcome: nextOut
			};
		}));
	};
	const handleUpdateStagedTotal = (idx, rawVal) => {
		const parsed = rawVal.trim() ? Number(rawVal.trim()) : null;
		const valid = parsed !== null && Number.isInteger(parsed) && parsed >= 2 && parsed <= 12 ? parsed : null;
		setStagedItems((prev) => prev.map((item, i) => i === idx ? {
			...item,
			total: valid
		} : item));
	};
	const handleRemoveStagedCell = (idx) => {
		setStagedItems((prev) => prev.filter((_, i) => i !== idx));
		setSelectedStageIdx(null);
	};
	const handleApplyStagedTable = (mode) => {
		if (stagedItems.length === 0) return;
		const built = buildPreSessionBacBoRounds(stagedItems, rounds, mode);
		onImportRounds(built, { replace: mode === "replace" });
		onTogglePreloadPanel(false);
		setSelectedStageIdx(null);
		setOcrImageMsg(mode === "replace" ? `Mesa carregada com ${stagedItems.length} jogadas anteriores! Análise de Surf, padrões e apostas atualizadas.` : `${stagedItems.length} jogadas adicionadas ao histórico (total: ${built.length}).`);
	};
	const handleRunLogicTests = () => {
		const report = runAllBacBoTests();
		setTestReport(report);
	};
	const handleDownloadBackupJson = () => {
		const payload = createBackupPayload(rounds);
		const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `bacbo_backup_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(url);
	};
	const handleDownloadCsv = () => {
		const csv = exportRoundsToCsv(rounds);
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `bacbo_historico_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	};
	const handleRestoreBackup = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		try {
			const restored = parseBackupPayload(await file.text());
			onImportRounds(restored, { replace: true });
			setInputError(null);
			setOcrImageMsg(`Backup restaurado com ${restored.length} rodadas.`);
		} catch (err) {
			setInputError(err instanceof Error ? err.message : "Erro ao restaurar backup.");
		}
	};
	const filteredHistory = (0, import_react.useMemo)(() => filterRounds(rounds, {
		dateFrom,
		dateTo,
		outcomeFilter,
		patternQuery
	}).slice().reverse(), [
		rounds,
		dateFrom,
		dateTo,
		outcomeFilter,
		patternQuery
	]);
	const roundById = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const r of rounds) map.set(r.id, r);
		return map;
	}, [rounds]);
	const beadColumns = (0, import_react.useMemo)(() => {
		const cols = [];
		const recentCells = analysis.beadPlate.slice(-108);
		const offsetCol = recentCells.length > 0 ? recentCells[0].col : 0;
		for (const cell of recentCells) {
			const localCol = cell.col - offsetCol;
			if (!cols[localCol]) cols[localCol] = [];
			cols[localCol][cell.row] = cell;
		}
		return cols;
	}, [analysis.beadPlate]);
	const { probabilities, strategies, streaks, ties, patterns, statistics, learning } = analysis;
	const roundCycle = getBacBoRoundCycleStatus(lastLiveResultAt, cycleNowMs ?? Date.now());
	const betStyle = betOptionStyle(strategies.recommendedBet);
	const bankrollPlan = (0, import_react.useMemo)(() => computeBankrollPlan(bankrollConfig, strategies.recommendedBet), [bankrollConfig, strategies.recommendedBet]);
	const topLearnedTransitions = (0, import_react.useMemo)(() => {
		const rows = [];
		for (const [k, counts] of Object.entries(persistentMemory.numberColorTransitions)) {
			const total = (counts.P ?? 0) + (counts.B ?? 0) + (counts.T ?? 0);
			if (total < 2) continue;
			const [numPart, colorPart] = k.split("_");
			const colorName = colorPart === "P" ? "AZUL" : colorPart === "B" ? "VERMELHO" : "EMPATE";
			const bestOutcome = counts.P >= counts.B && counts.P >= counts.T ? "P" : counts.B >= counts.T ? "B" : "T";
			const bestPct = Math.round((counts[bestOutcome] ?? 0) / total * 100);
			rows.push({
				key: k,
				label: `${numPart === "ANY" ? "—" : numPart} ${colorName}`,
				total,
				counts,
				bestOutcome,
				bestPct
			});
		}
		return rows.sort((a, b) => b.total - a.total || b.bestPct - a.bestPct).slice(0, 8);
	}, [persistentMemory]);
	const handleCopyOneMessageIa = async () => {
		const recent12 = rounds.slice(-12).map((r) => `${r.winningTotal ?? "?"}${r.outcome === "P" ? " AZUL" : r.outcome === "B" ? " VERMELHO" : " EMPATE"}`).join(" | ");
		const activeSignalsTxt = strategies.strategies.filter((s) => s.currentSignal.active).map((s) => `${s.name} -> ${formatOutcomeShort(s.currentSignal.suggestion)} (${s.currentSignal.reason})`).join("; ");
		const summaryText = [
			"=== BASE BAC BO (SNIPER + ESTRUTURAL + PROTEÇÃO 10%) ===",
			`Regras: Alternância (ignora/pausa 1 Tie) · Xadrez Posicional (linhas/colunas/números 2-12) · Surf (3ª-4ª casa, pausa 1 rodada após Empate, bloqueio total na 6ª+ casa) · Sniper 2x2x2 · Escadinha 3-2-1 · Corte Mínimo ${bankrollConfig.corteMinimoPct}% · Stake ${bankrollConfig.stakePct}% + ${bankrollConfig.tieProtectionPct}% Empate (90% devolução cor + 4x..88x).`,
			`Sessão: Base ${baseCount} · Ao vivo ${sessionCount} · Memória Global ${persistentMemory.totalLearnedRounds} jogadas (${persistentMemory.sessionsCount} sessões).`,
			`Últimas 12 [NÚMERO COR]: ${recent12 || "Mesa vazia"}`,
			`Leitura Atual: ${strategies.statusLabel} | Sugestão: ${strategies.recommendedLabel} (${strategies.confidencePct}%) | Surf: ${streaks.surf.status} (${streaks.surf.summary})`,
			`Gale/Entrada: ${strategies.galeAdvice} | Banca: ${bankrollConfig.bancaAtual.toFixed(2)} (Stake Cor ${bankrollPlan.stakeCor.toFixed(2)} + Empate ${bankrollPlan.stakeEmpate.toFixed(2)})`,
			activeSignalsTxt ? `Sinais Ativos: ${activeSignalsTxt}` : "Sinais Ativos: Nenhum acima do corte.",
			"Diretriz obrigatória: Tratar todas as leituras como critério de organização e disciplina, nunca como garantia matemática, pois cada lançamento de dados é aleatório e independente."
		].join("\n");
		try {
			await navigator.clipboard.writeText(summaryText);
			setCopiedPromptMsg(true);
			window.setTimeout(() => setCopiedPromptMsg(false), 2600);
		} catch {
			setOcrImageMsg("Não foi possível copiar automaticamente neste navegador.");
		}
	};
	const last5Slots = (0, import_react.useMemo)(() => {
		const evals = statistics.last5Evaluations;
		const padded = [];
		const missing = Math.max(0, 5 - evals.length);
		for (let i = 0; i < missing; i++) padded.push(null);
		for (const ev of evals) padded.push(ev);
		return padded;
	}, [statistics.last5Evaluations]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-slate-800 bg-[#131924] p-4 sm:p-5 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col lg:flex-row lg:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-400",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Histórico Mesa: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-slate-100",
									children: statistics.importedCount
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Apostas Reais:",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-100",
										children: statistics.placedBets.suggestions
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-emerald-400 font-semibold",
									children: [
										"Acerto Real:",
										" ",
										statistics.placedBets.suggestions > 0 ? `${statistics.placedBets.hitRatePct.toFixed(1)}% (${statistics.placedBets.hits})` : `${statistics.overall.hitRatePct.toFixed(1)}% (${statistics.overall.hits})`
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-red-400 font-semibold",
									children: [
										"Erros:",
										" ",
										statistics.placedBets.suggestions > 0 ? statistics.placedBets.misses : statistics.overall.misses
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-blue-300 font-semibold",
									children: [
										"Memória: ",
										persistentMemory.totalLearnedRounds,
										" (",
										persistentMemory.sessionsCount,
										"s)"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-300",
									children: strategies.marketRegimeLabel
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-slate-400",
									children: [analysis.analysisDurationMs.toFixed(1), "ms"]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-xl sm:text-2xl font-semibold text-slate-100",
							children: "Bac Bo Ao Vivo — Sniper, Grelha 2–12 & Proteção de Banca"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: screenshotInputRef,
								type: "file",
								accept: "image/*",
								onChange: handleScanScreenshot,
								className: "hidden"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => onTogglePreloadPanel(!showPreloadPanel),
								className: `inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${showPreloadPanel ? "bg-blue-600 text-white" : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Carregar Print (Resultados)" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onLoadSample,
								className: "rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
								children: "Exemplo"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onUndoLast,
								disabled: rounds.length === 0,
								className: "inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Desfazer" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onResetSessionOnly,
								title: "Apaga apenas a grelha e os dados desta sessão, mantendo toda a memória contínua global",
								className: "rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
								children: "Zerar Sessão (0%)"
							}),
							!confirmReset ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setConfirmReset(true),
								className: "inline-flex items-center gap-1 rounded-lg border border-slate-800 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-300 hover:border-red-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Limpar Tudo" })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										onResetAll();
										setConfirmReset(false);
									},
									className: "rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer whitespace-nowrap shrink-0",
									children: "Confirmar"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setConfirmReset(false),
									className: "rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-300 cursor-pointer",
									children: "Cancelar"
								})]
							})
						]
					})]
				}), ocrImageMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border border-blue-500/35 bg-blue-500/10 px-3.5 py-2 text-xs text-blue-200 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ocrImageMsg }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setOcrImageMsg(null),
						className: "underline shrink-0 cursor-pointer",
						children: "OK"
					})]
				})]
			}),
			showPreloadPanel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-blue-500/45 bg-[#131924] p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-100",
							children: "Carregar Print dos Resultados Anteriores"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-400 mt-0.5",
							children: "Envie um print da grelha de bolas (Azul / Vermelho / Amarelo) ou cole a sequência antes de começar a apostar."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex rounded-lg border border-slate-800 bg-[#0B0F17] p-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setPreloadTab("image"),
									className: `rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${preloadTab === "image" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"}`,
									children: "Print da Grelha"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setPreloadTab("batch"),
									className: `rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${preloadTab === "batch" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"}`,
									children: "Digitar Sequência"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => onTogglePreloadPanel(false),
								className: "rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer",
								children: "Fechar"
							})]
						})]
					}),
					preloadTab === "image" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0B0F17] p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setCropIsPlateOnly(true),
									className: `rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${cropIsPlateOnly ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300" : "border-slate-700 text-slate-400 hover:text-slate-200"}`,
									children: "Print Só dos Resultados (Recomendado)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setCropIsPlateOnly(false),
									className: `rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${!cropIsPlateOnly ? "border-amber-500/60 bg-amber-500/15 text-amber-300" : "border-slate-700 text-slate-400 hover:text-slate-200"}`,
									children: "Print da Tela Inteira"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-400",
								children: "Suporta bolas com letras (P / B / T) e bolas com números (2–12), lidas da esquerda para a direita, de cima para baixo."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: isScanningPlateImage,
							onClick: () => screenshotInputRef.current?.click(),
							className: "inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isScanningPlateImage ? "A ler resultados..." : "Escolher Imagem" })]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 rounded-lg border border-slate-800 bg-[#0B0F17] p-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 2,
									max: 12,
									value: batchQuickTotal,
									onChange: (e) => setBatchQuickTotal(e.target.value),
									placeholder: "Total (opcional 2–12)",
									className: "w-40 rounded-lg border border-slate-700 bg-[#131924] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleAppendQuickStaged("P"),
									className: "rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 cursor-pointer",
									children: "+ Azul (P)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleAppendQuickStaged("T"),
									className: "rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500 cursor-pointer",
									children: "+ Amarelo (T)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleAppendQuickStaged("B"),
									className: "rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600 cursor-pointer",
									children: "+ Vermelho (B)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										if (stagedItems.length > 0) setStagedItems((prev) => prev.slice(0, -1));
									},
									className: "rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer",
									children: "Apagar Último"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							value: batchInputText,
							onChange: (e) => handleBatchTextChange(e.target.value),
							placeholder: "Cole a sequência do mais antigo ao mais recente. Ex: P B P P T B B...",
							className: "w-full rounded-lg border border-slate-700 bg-[#131924] px-3 py-2 font-mono text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
						})]
					}),
					stagedItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 rounded-lg border border-slate-800 bg-[#0B0F17] p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-emerald-300",
									children: stagedEngineInfo ?? `${stagedItems.length} jogadas prontas`
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-400",
									children: "Toque numa bola abaixo caso precise corrigir a cor antes de carregar."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto pb-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "inline-flex gap-1.5",
									children: Array.from({ length: Math.ceil(stagedItems.length / 6) }, (_, colIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-rows-6 gap-1.5",
										children: Array.from({ length: 6 }, (_, rowIdx) => {
											const itemIdx = colIdx * 6 + rowIdx;
											const item = stagedItems[itemIdx];
											if (!item) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-7 w-7 rounded-full border border-slate-800/60 bg-slate-950/50" }, rowIdx);
											const st = outcomeStyle(item.outcome);
											const isSel = selectedStageIdx === itemIdx;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setSelectedStageIdx(isSel ? null : itemIdx),
												title: `#${itemIdx + 1} · Toque para editar`,
												className: `h-7 w-7 rounded-full border font-mono text-[11px] font-bold text-white cursor-pointer flex items-center justify-center ${st.bg} ${isSel ? "ring-2 ring-white scale-105" : ""}`,
												children: item.total ?? item.outcome
											}, itemIdx);
										})
									}, colIdx))
								})
							}),
							selectedStageIdx !== null && stagedItems[selectedStageIdx] && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 rounded-lg border border-slate-700 bg-[#131924] px-3 py-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-slate-300",
										children: [
											"Jogada #",
											selectedStageIdx + 1,
											":"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleCycleStagedOutcome(selectedStageIdx),
										className: "rounded border border-slate-600 bg-slate-800 px-2.5 py-1 font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer",
										children: [
											"Mudar Cor (",
											formatOutcomeShort(stagedItems[selectedStageIdx].outcome),
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 2,
										max: 12,
										value: stagedItems[selectedStageIdx].total ?? "",
										onChange: (e) => handleUpdateStagedTotal(selectedStageIdx, e.target.value),
										placeholder: "Nº 2–12",
										className: "w-20 rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 font-mono text-xs text-slate-100"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => handleRemoveStagedCell(selectedStageIdx),
										className: "rounded border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-red-300 hover:bg-red-500/20 cursor-pointer",
										children: "Remover"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-end gap-2 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => handleApplyStagedTable("append"),
									className: "rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer",
									children: [
										"Adicionar ao Histórico (",
										rounds.length,
										" + ",
										stagedItems.length,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => handleApplyStagedTable("replace"),
									className: "rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer",
									children: [
										"Carregar na Mesa (",
										stagedItems.length,
										" jogadas)"
									]
								})]
							})
						]
					})
				]
			}),
			activeTab === "live" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: `rounded-xl border p-5 space-y-4 ${betStyle.panel}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col lg:flex-row lg:items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-400",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold uppercase tracking-wider text-amber-300",
												children: "Aposta Recomendada"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: strategies.statusLabel === "BLOQUEADO (SURF 6+)" ? "text-red-400 font-bold" : strategies.statusLabel === "CORTE ABAIXO DO MÍNIMO" ? "text-amber-300 font-bold" : strategies.statusLabel === "PADRÃO IDENTIFICADO" ? "text-emerald-300 font-bold" : "",
												children: strategies.statusLabel
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Estratégias: ",
												strategies.agreeingCount,
												"/",
												strategies.totalStrategies
											] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Corte ≥ ",
												strategies.corteMinimoPct,
												"%"
											] }),
											strategies.bestStrategyName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-emerald-300",
												children: ["Líder: ", strategies.bestStrategyName]
											})] })
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-flex items-center rounded-lg border px-4 py-2 font-display text-lg sm:text-xl font-bold tracking-wide ${betStyle.badge}`,
											children: strategies.recommendedLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-mono text-xs tabular-nums space-y-0.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-100 font-semibold flex flex-wrap items-center gap-2",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Prob. Realista:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
																className: "text-emerald-300",
																children: [
																	strategies.realisticProbPct.toFixed(1),
																	"% ± ",
																	strategies.uncertaintyPct,
																	"%"
																]
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-slate-400",
															children: "·"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-slate-300",
															children: [
																"Convergência: ",
																strategies.confidencePct,
																"%"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-slate-400",
															children: "·"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: strategies.galeAdvice })
													]
												}),
												!strategies.sampleSufficient && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-amber-300 text-[11px]",
													children: "Dados insuficientes (<12 rodadas): probabilidade ancorada no teórico dos dados (44.4% / 11.3%)."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-emerald-300",
													children: [
														"Stake Cor: ",
														bankrollPlan.stakeCor.toFixed(2),
														" (",
														bankrollConfig.stakePct,
														"%) · Proteção Empate (",
														bankrollConfig.tieProtectionPct,
														"%):",
														" ",
														bankrollPlan.stakeEmpate.toFixed(2)
													]
												}),
												strategies.tieHedgeActive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-amber-300",
													children: [
														"Cobertura Empate Ativa: devolução 90% cor (",
														bankrollPlan.devolucaoCorEmpate.toFixed(2),
														") + 4× a 88×"
													]
												})
											]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-3 gap-2.5 text-center font-mono tabular-nums shrink-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg border border-blue-500/35 bg-[#0B0F17]/90 px-3 py-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[10px] text-blue-300",
												children: "AZUL (44.4%)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-base font-bold text-blue-400",
												children: [probabilities.modelEstimate.player.toFixed(1), "%"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg border border-amber-500/35 bg-[#0B0F17]/90 px-3 py-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[10px] text-amber-300",
												children: "AMARELO (11.3%)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-base font-bold text-amber-300",
												children: [probabilities.modelEstimate.tie.toFixed(1), "%"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg border border-red-500/35 bg-[#0B0F17]/90 px-3 py-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[10px] text-red-300",
												children: "VERMELHO (44.4%)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-base font-bold text-red-400",
												children: [probabilities.modelEstimate.banker.toFixed(1), "%"]
											})]
										})
									]
								})]
							}),
							strategies.dualBetRisk && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-amber-500/40 bg-[#0B0F17]/90 p-3.5 space-y-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-amber-300",
											children: [
												"Aposta Dupla Ativa: ",
												strategies.dualBetRisk.primaryLabel,
												" + Empate (Risco Transparente)"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-slate-200 tabular-nums",
											children: [
												"Cobertura Total: ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [strategies.dualBetRisk.winProbPct.toFixed(1), "%"] }),
												" (",
												strategies.dualBetRisk.primaryColorProbPct.toFixed(1),
												"% cor + ",
												strategies.dualBetRisk.tieCoverProbPct.toFixed(1),
												"% empate)"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px] tabular-nums",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded border border-slate-800 bg-[#131924] px-2.5 py-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-slate-400",
													children: "Vitória da Cor"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-emerald-400 font-bold",
													children: [
														"+",
														strategies.dualBetRisk.netOnColorWin.toFixed(2),
														" u"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded border border-slate-800 bg-[#131924] px-2.5 py-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-slate-400",
													children: "Empate (4×..88×)"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-amber-300 font-bold",
													children: [
														"+",
														strategies.dualBetRisk.netOnTieCoverMin.toFixed(2),
														" a +",
														strategies.dualBetRisk.netOnTieCoverMax.toFixed(2),
														" u"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded border border-slate-800 bg-[#131924] px-2.5 py-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-400",
													children: [
														"Risco Perda (",
														strategies.dualBetRisk.lossProbPct.toFixed(1),
														"%)"
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-red-400 font-bold",
													children: [strategies.dualBetRisk.netOnLoss.toFixed(2), " u"]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded border border-slate-800 bg-[#131924] px-2.5 py-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-slate-400",
													children: "EV Estimado"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-200 font-bold",
													children: [
														strategies.dualBetRisk.expectedValuePct >= 0 ? "+" : "",
														strategies.dualBetRisk.expectedValuePct.toFixed(2),
														"%"
													]
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-400",
										children: strategies.dualBetRisk.riskSummary
									})
								]
							}),
							strategies.numberColorSequenceInsight && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-blue-500/35 bg-blue-500/10 px-4 py-2 text-xs text-blue-200",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Leitura [Número, Cor]:" }),
									" ",
									strategies.numberColorSequenceInsight
								]
							}),
							strategies.flipHandAlert && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: strategies.flipHandAlert })]
							}),
							strategies.blockedReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-red-500/45 bg-red-500/10 px-4 py-2.5 text-xs text-red-200 flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-4 w-4 shrink-0 text-red-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Filtro de Segurança:" }),
									" ",
									strategies.blockedReason
								] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-lg border px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${streaks.surf.status === "BLOQUEADO_6_MAIS" ? "border-red-500/50 bg-red-500/15 text-red-200" : streaks.surf.status === "PAUSA_EMPATE" ? "border-amber-500/50 bg-amber-500/15 text-amber-200" : streaks.surf.status === "SURF_ATIVO" ? "border-emerald-500/45 bg-emerald-500/10 text-emerald-200" : streaks.surf.status === "INICIO_SURF" ? "border-blue-500/45 bg-blue-500/10 text-blue-200" : streaks.surf.status === "RISCO_QUEBRA" ? "border-amber-500/45 bg-amber-500/10 text-amber-200" : "border-slate-800 bg-[#0B0F17] text-slate-300"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 font-medium",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { className: "h-4 w-4 shrink-0 text-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "uppercase",
											children: [streaks.surf.status === "BLOQUEADO_6_MAIS" ? "Surf Bloqueado (6+)" : streaks.surf.status === "PAUSA_EMPATE" ? "Pausa Obrigatória (Empate)" : streaks.surf.status === "SURF_ATIVO" ? "Surf Ativo" : streaks.surf.status === "INICIO_SURF" ? "Possível Início de Surf" : streaks.surf.status === "RISCO_QUEBRA" ? "Risco de Quebra de Surf" : "Monitor de Surf", ":"]
										}),
										" ",
										streaks.surf.summary
									] })]
								}), streaks.surf.sampleCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-mono tabular-nums text-[11px] shrink-0",
									children: [
										"Cont: ",
										streaks.surf.continuationProbPct.toFixed(0),
										"% · Quebra:",
										" ",
										streaks.surf.breakProbPct.toFixed(0),
										"% (n=",
										streaks.surf.sampleCount,
										")"
									]
								})]
							}),
							strategies.chessScenarios.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 border-t border-slate-800/80 pt-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-200",
										children: "Avaliação Multi-Cenário (Estilo Xadrez — Risco vs Retorno)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-slate-400",
										children: "Comparação realista de todas as ações possíveis sem assumir certeza"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px] font-mono tabular-nums",
									children: strategies.chessScenarios.map((sc) => {
										const isBest = sc.action === strategies.recommendedBet;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `rounded-lg border p-2.5 space-y-1 ${isBest ? "border-emerald-500/60 bg-emerald-950/25" : "border-slate-800 bg-[#0B0F17]"}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-1 font-sans font-bold text-slate-100",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "truncate",
														children: sc.actionLabel
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: sc.lookaheadScore >= 0 ? "text-emerald-400" : "text-red-400",
														children: [sc.lookaheadScore >= 0 ? "+" : "", sc.lookaheadScore.toFixed(0)]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-300",
													children: [
														"Cob: ",
														sc.winCoverProbPct.toFixed(1),
														"% · EV:",
														" ",
														sc.expectedValuePct >= 0 ? "+" : "",
														sc.expectedValuePct.toFixed(1),
														"%"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-sans text-[10px] text-slate-400 line-clamp-2",
													children: sc.note
												})
											]
										}, sc.action);
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs border-t border-slate-800/80 pt-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "font-semibold text-slate-200 flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5 text-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Por que esta aposta foi escolhida" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "space-y-0.5 text-slate-300 list-disc pl-4",
										children: strategies.reasons.map((r, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: r }, idx))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col justify-between gap-2 text-slate-400",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										"Padrão atual na cauda:",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-200",
											children: patterns.activePatternSummary
										}),
										" · Último Amarelo (Empate):",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "font-mono text-amber-300 tabular-nums",
											children: ties.totalTies > 0 ? `há ${ties.roundsSinceLastTie} jogadas` : "nenhum"
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[11px] text-slate-500",
										children: "Importante: os lançamentos de dados do Bac Bo são independentes; identificação de padrões organiza a gestão de risco, não garante probabilidade maior na jogada seguinte."
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 font-sans font-semibold text-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-4 w-4 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Banca & Proteção:" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-300",
										children: [
											"Atual:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-100",
												children: bankrollConfig.bancaAtual.toFixed(2)
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: bankrollPlan.lucroSessao >= 0 ? "text-emerald-400 font-bold" : "text-red-400 font-bold",
										children: [
											"Sessão: ",
											bankrollPlan.lucroSessao >= 0 ? "+" : "",
											bankrollPlan.lucroSessao.toFixed(2),
											" (",
											bankrollPlan.lucroSessaoPct.toFixed(1),
											"%)"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-amber-300",
										children: [
											"Stop Green: ",
											bankrollConfig.stopGreenPct,
											"% (",
											bankrollPlan.metaStopGreenValor.toFixed(0),
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: bankrollPlan.status === "STOP_LOSS" ? "text-red-400 font-bold" : bankrollPlan.status === "MODO_GORDURA" ? "text-amber-300 font-bold" : bankrollPlan.status === "STOP_GREEN_META" ? "text-emerald-400 font-bold" : "text-slate-300",
										children: [
											"Estado:",
											" ",
											bankrollPlan.status === "STOP_GREEN_META" ? "META BATIDA" : bankrollPlan.status === "MODO_GORDURA" ? "MODO GORDURA (50%)" : bankrollPlan.status === "STOP_LOSS" ? "STOP LOSS ATINGIDO" : "OPERANDO"
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onChangeBankrollConfig({
										...bankrollConfig,
										operandoGordura: !bankrollConfig.operandoGordura
									}),
									className: `rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${bankrollConfig.operandoGordura ? "border-amber-400/60 bg-amber-500/20 text-amber-200" : "border-slate-700 bg-[#0B0F17] text-slate-300 hover:bg-slate-800"}`,
									children: bankrollConfig.operandoGordura ? "Gordura ON (50%)" : "Modo Gordura"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowBankrollPanel((v) => !v),
									className: "inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Configurar Banca & Corte" }), showBankrollPanel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-3.5 w-3.5" })]
								})]
							})]
						}), showBankrollPanel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-800 pt-3 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Banca Inicial"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										step: "any",
										value: bankrollConfig.bancaInicial,
										onChange: (e) => {
											const v = Math.max(1, Number(e.target.value) || 1);
											onChangeBankrollConfig({
												...bankrollConfig,
												bancaInicial: v
											});
										},
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Banca Atual"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										step: "any",
										value: bankrollConfig.bancaAtual,
										onChange: (e) => {
											const v = Math.max(0, Number(e.target.value) || 0);
											onChangeBankrollConfig({
												...bankrollConfig,
												bancaAtual: v
											});
										},
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Stake Cor (1–5%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: .5,
										max: 10,
										step: .5,
										value: bankrollConfig.stakePct,
										onChange: (e) => onChangeBankrollConfig({
											...bankrollConfig,
											stakePct: Math.min(10, Math.max(.5, Number(e.target.value) || 1))
										}),
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Empate (% Cor)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										max: 30,
										step: 1,
										value: bankrollConfig.tieProtectionPct,
										onChange: (e) => onChangeBankrollConfig({
											...bankrollConfig,
											tieProtectionPct: Math.min(30, Math.max(0, Number(e.target.value) || 0))
										}),
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Corte Mín. (%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 45,
										max: 85,
										step: 1,
										value: bankrollConfig.corteMinimoPct,
										onChange: (e) => onChangeBankrollConfig({
											...bankrollConfig,
											corteMinimoPct: Math.min(85, Math.max(45, Number(e.target.value) || 58))
										}),
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Stop Green (%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										max: 30,
										step: .5,
										value: bankrollConfig.stopGreenPct,
										onChange: (e) => onChangeBankrollConfig({
											...bankrollConfig,
											stopGreenPct: Math.min(30, Math.max(1, Number(e.target.value) || 5))
										}),
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Stop Loss (%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 5,
										max: 50,
										step: 1,
										value: bankrollConfig.stopLossPct,
										onChange: (e) => onChangeBankrollConfig({
											...bankrollConfig,
											stopLossPct: Math.min(50, Math.max(5, Number(e.target.value) || 15))
										}),
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] text-slate-400 mb-1",
										children: "Gale Máx."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: bankrollConfig.maxGale,
										onChange: (e) => onChangeBankrollConfig({
											...bankrollConfig,
											maxGale: Number(e.target.value)
										}),
										className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1.5 font-mono text-slate-100",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 0,
												children: "G0 (Tiro Seco)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 1,
												children: "G1 (Máx 1 Gale)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 2,
												children: "G2 (Máx 2 Gales)"
											})
										]
									})] })
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Multiplicadores Empate: 6/7/8 → 4× · 5/9 → 6× · 4/10 → 10× · 3/11 → 25× · 2/12 → 88× (+90% devolução na cor)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onChangeBankrollConfig({
										...bankrollConfig,
										bancaInicial: bankrollConfig.bancaAtual,
										operandoGordura: false
									}),
									className: "text-amber-300 underline cursor-pointer",
									children: "Fixar Banca Atual como Nova Inicial"
								})]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-100",
								children: "Últimas 5 Previsões — Certo / Errado"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-xs text-slate-400 tabular-nums",
								children: [
									statistics.last5Evaluations.filter((e) => e.hit).length,
									"/",
									statistics.last5Evaluations.length,
									" certas nas últimas 5 avaliadas"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-5 gap-2.5",
							children: last5Slots.map((ev, idx) => {
								if (!ev) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-dashed border-slate-800 bg-[#0B0F17] p-3 text-center text-xs text-slate-500 flex flex-col justify-center min-h-[76px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Partida ", idx + 1] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] mt-0.5",
										children: "Aguardando entrada"
									})]
								}, `empty-${idx}`);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-lg border p-3 flex flex-col justify-between gap-1.5 min-h-[76px] ${ev.hit ? "border-emerald-500/45 bg-emerald-950/20" : "border-red-500/45 bg-red-950/20"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-400",
												children: ["#", ev.roundNumber]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `inline-flex items-center gap-1 font-bold ${ev.hit ? "text-emerald-400" : "text-red-400"}`,
												children: [ev.hit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ev.hit ? "CERTO" : "ERRADO" })]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-xs font-semibold text-slate-100 truncate",
											children: ["Prev: ", ev.predictedLabel]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-[11px] text-slate-300 font-mono",
											children: [
												"Saiu: ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: ev.actualLabel }),
												ev.tieCovered ? " (Coberto)" : ""
											]
										})
									]
								}, `${ev.roundNumber}-${idx}`);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-100",
								children: "Percentuais de Acerto e Erro por Cor"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-xs text-slate-400 tabular-nums",
								children: [
									"Frequência na mesa — Azul ",
									probabilities.observed.player.toFixed(1),
									"% · Vermelho",
									" ",
									probabilities.observed.banker.toFixed(1),
									"% · Amarelo",
									" ",
									probabilities.observed.tie.toFixed(1),
									"%"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3",
							children: [
								{
									key: "P",
									title: "Azul (Jogador)",
									stat: statistics.byOption.P,
									border: "border-blue-500/35",
									accent: "text-blue-400",
									bar: "bg-blue-500"
								},
								{
									key: "B",
									title: "Vermelho (Banca)",
									stat: statistics.byOption.B,
									border: "border-red-500/35",
									accent: "text-red-400",
									bar: "bg-red-500"
								},
								{
									key: "T",
									title: "Amarelo (Empate)",
									stat: statistics.byOption.T,
									border: "border-amber-500/35",
									accent: "text-amber-300",
									bar: "bg-amber-400"
								},
								{
									key: "PT",
									title: "Dupla: Azul + Amarelo",
									stat: statistics.byBetOption.PT,
									border: "border-blue-400/30",
									accent: "text-blue-300",
									bar: "bg-blue-400"
								},
								{
									key: "BT",
									title: "Dupla: Vermelho + Amarelo",
									stat: statistics.byBetOption.BT,
									border: "border-red-400/30",
									accent: "text-red-300",
									bar: "bg-red-400"
								}
							].map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-lg border ${card.border} bg-[#0B0F17] p-3.5 space-y-2`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `text-xs font-bold ${card.accent}`,
										children: card.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-baseline justify-between font-mono tabular-nums text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-emerald-400 font-bold",
											children: [
												"Acerto: ",
												card.stat.hitRatePct.toFixed(1),
												"%"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-red-400 font-bold",
											children: [
												"Erro: ",
												card.stat.errorRatePct.toFixed(1),
												"%"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-1.5 w-full rounded bg-slate-800 overflow-hidden",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `h-full ${card.bar}`,
											style: { width: `${Math.min(100, card.stat.hitRatePct)}%` }
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "font-mono text-[11px] text-slate-400 tabular-nums",
										children: [
											card.stat.hits,
											" certas · ",
											card.stat.misses,
											" erradas (",
											card.stat.suggestions,
											" ",
											"entradas)"
										]
									})
								]
							}, card.key))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-12 gap-5 items-start",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "lg:col-span-5 rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-semibold text-slate-100",
										children: "Registar Resultado [NÚMERO 2–12] → [COR]"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-400 mt-0.5",
										children: "1º marque a soma (2 a 12) · 2º toque na cor para alimentar a grelha numérica e a memória global."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `rounded-md border px-2 py-1 font-mono text-[11px] font-semibold tabular-nums shrink-0 ${roundCycle.phase === "BETTING_WINDOW" ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300" : roundCycle.phase === "ROLLING" ? "border-amber-500/50 bg-amber-500/15 text-amber-300" : "border-slate-700 bg-[#0B0F17] text-slate-300"}`,
										children: roundCycle.label
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[11px] font-mono text-slate-400",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "1. Número da Rodada (2–12):" }), selectedWinningNum !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setSelectedWinningNum(null),
											className: "text-amber-300 underline cursor-pointer",
											children: [
												"Selecionado: ",
												selectedWinningNum,
												" (limpar)"
											]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Opcional — toque para incluir" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-6 sm:grid-cols-11 gap-1.5",
										children: [
											2,
											3,
											4,
											5,
											6,
											7,
											8,
											9,
											10,
											11,
											12
										].map((n) => {
											const active = selectedWinningNum === n;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setSelectedWinningNum(active ? null : n),
												className: `rounded-md border py-2 font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${active ? "border-amber-400 bg-amber-400 text-slate-950" : "border-slate-700 bg-[#0B0F17] text-slate-200 hover:border-slate-500 hover:bg-slate-800"}`,
												children: n
											}, n);
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-slate-400",
											children: "2. Cor Vencedora:"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1.5 text-slate-300 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: countAsPlacedBet && strategies.recommendedBet !== "NONE",
												disabled: strategies.recommendedBet === "NONE",
												onChange: (e) => setCountAsPlacedBet(e.target.checked),
												className: "accent-emerald-500 h-3.5 w-3.5"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: strategies.recommendedBet === "NONE" ? "Sem entrada sugerida (só registo)" : "Contar como aposta efetiva nesta rodada" })]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-3 gap-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleQuickOutcome("P"),
												className: "rounded-lg border border-blue-400/60 bg-blue-600 py-3.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-500 transition-colors cursor-pointer",
												children: ["+ AZUL", selectedWinningNum !== null ? ` (${selectedWinningNum})` : ""]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleQuickOutcome("T"),
												className: "rounded-lg border border-amber-400/60 bg-amber-600 py-3.5 text-xs sm:text-sm font-bold text-white hover:bg-amber-500 transition-colors cursor-pointer",
												children: ["+ AMARELO", selectedWinningNum !== null ? ` (${selectedWinningNum})` : ""]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleQuickOutcome("B"),
												className: "rounded-lg border border-red-400/60 bg-[#B91C1C] py-3.5 text-xs sm:text-sm font-bold text-white hover:bg-red-600 transition-colors cursor-pointer",
												children: ["+ VERMELHO", selectedWinningNum !== null ? ` (${selectedWinningNum})` : ""]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleQuickCommandSubmit,
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: quickCommandInput,
										onChange: (e) => setQuickCommandInput(e.target.value),
										placeholder: "Comando rápido: \"8 AZUL\", \"10 VERMELHO\", \"7 EMPATE\"",
										className: "flex-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer shrink-0",
										children: "Registar"
									})]
								}),
								inputError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-red-400",
									children: inputError
								}),
								onChangeBacBoScanMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-400",
										children: "Leitura OCR APK:"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "inline-flex rounded-lg border border-slate-800 bg-[#0B0F17] p-0.5",
										children: [
											{
												id: "auto",
												label: "Auto"
											},
											{
												id: "blocks",
												label: "Dados"
											},
											{
												id: "bead_plate",
												label: "Grelha"
											}
										].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => onChangeBacBoScanMode(m.id),
											className: `rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${bacboScanMode === m.id ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"}`,
											children: m.label
										}, m.id))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowTotalsForm((v) => !v),
									className: "w-full flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-300 hover:text-slate-100 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Informar totais / valores dos dados (opcional)" }), showTotalsForm ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-3.5 w-3.5" })]
								}),
								showTotalsForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleTotalsSubmit,
									className: "space-y-3 border-t border-slate-800 pt-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] text-blue-300 mb-1",
												children: "Total Azul (2–12)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 2,
												max: 12,
												value: pTotalInput,
												onChange: (e) => setPTotalInput(e.target.value),
												placeholder: "Ex: 9",
												className: "w-full rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] text-red-300 mb-1",
												children: "Total Vermelho (2–12)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 2,
												max: 12,
												value: bTotalInput,
												onChange: (e) => setBTotalInput(e.target.value),
												placeholder: "Ex: 7",
												className: "w-full rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-red-500 focus:outline-none"
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] text-slate-400 shrink-0",
														children: "Dados Azul:"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "number",
														min: 1,
														max: 6,
														value: pDice1,
														onChange: (e) => setPDice1(e.target.value),
														placeholder: "D1",
														className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 font-mono text-xs text-slate-100"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "number",
														min: 1,
														max: 6,
														value: pDice2,
														onChange: (e) => setPDice2(e.target.value),
														placeholder: "D2",
														className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 font-mono text-xs text-slate-100"
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] text-slate-400 shrink-0",
														children: "Dados Verm:"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "number",
														min: 1,
														max: 6,
														value: bDice1,
														onChange: (e) => setBDice1(e.target.value),
														placeholder: "D1",
														className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 font-mono text-xs text-slate-100"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "number",
														min: 1,
														max: 6,
														value: bDice2,
														onChange: (e) => setBDice2(e.target.value),
														placeholder: "D2",
														className: "w-full rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 font-mono text-xs text-slate-100"
													})
												]
											})]
										}),
										inputError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-red-400",
											children: inputError
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "submit",
											className: "w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Registar com Totais" })]
										})
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "lg:col-span-7 rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-semibold text-slate-100",
										children: "Grelha de Resultados · Bead Plate (6 Linhas)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 font-mono text-xs tabular-nums",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-emerald-400",
												children: ["✓ ", statistics.overall.hits]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-red-400",
												children: ["✕ ", statistics.overall.misses]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-400",
												children: [
													"(",
													rounds.length,
													" jogadas)"
												]
											})
										]
									})]
								}),
								rounds.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400 space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Mesa vazia. Carregue o print dos resultados anteriores para iniciar com o histórico lido ou registe o primeiro resultado." }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onTogglePreloadPanel(true),
										className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Carregar Print dos Resultados" })]
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto pb-1",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "inline-flex gap-1.5",
										children: beadColumns.map((colCells, colIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid grid-rows-6 gap-1.5",
											children: Array.from({ length: 6 }, (_, rowIdx) => {
												const cell = colCells?.[rowIdx];
												if (!cell) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-7 w-7 rounded-full border border-slate-800/70 bg-[#0B0F17]" }, rowIdx);
												const st = outcomeStyle(cell.outcome);
												const rec = roundById.get(cell.recordId);
												const pred = rec?.predictionBefore;
												const predBet = pred?.recommendedBet ?? pred?.suggestion ?? "NONE";
												const isHit = predBet !== "NONE" ? predBet === "PT" ? cell.outcome === "P" || cell.outcome === "T" : predBet === "BT" ? cell.outcome === "B" || cell.outcome === "T" : predBet === cell.outcome : null;
												const scoreTxt = rec && rec.playerTotal !== null && rec.bankerTotal !== null ? ` ${rec.playerTotal}×${rec.bankerTotal}` : cell.winningTotal ? ` (${cell.winningTotal})` : "";
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													title: `#${cell.roundNumber} · ${formatOutcomeShort(cell.outcome)}${scoreTxt}${isHit !== null ? ` · Sugerido: ${formatBetOptionShort(predBet)} (${isHit ? "CERTO" : "ERRADO"})` : ""}`,
													className: `relative inline-flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[11px] font-bold text-white tabular-nums ${st.bg}`,
													children: [cell.winningTotal ?? cell.outcome, isHit !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `absolute -top-1 -right-1 inline-flex h-3 w-3 items-center justify-center rounded-full text-[8px] font-black leading-none ring-1 ring-[#131924] ${isHit ? "bg-emerald-400 text-slate-950" : "bg-slate-950 text-red-400 border border-red-400"}`,
														children: isHit ? "✓" : "✕"
													})]
												}, cell.recordId);
											})
										}, colIdx))
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-[11px] font-mono text-slate-400 tabular-nums",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										"Últimos:",
										" ",
										rounds.length > 0 ? rounds.slice(-10).reverse().map((r) => `${formatOutcomeShort(r.outcome)}${r.winningTotal ? `(${r.winningTotal})` : ""}`).join(" · ") : "Nenhum"
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										"OCR: ",
										scanDebug.lastReadTime,
										" · ",
										scanDebug.lastOutcomeLabel
									] })]
								})
							]
						})]
					})
				]
			}),
			activeTab === "patterns" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-base font-semibold text-slate-100 flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-4 w-4 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Detector de Surf (Mesma Cor Seguida) e Corridas" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-xs text-amber-300",
								children: streaks.surf.summary
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-3 gap-4",
							children: [
								"P",
								"B",
								"T"
							].map((side) => {
								const s = streaks.bySide[side];
								const st = outcomeStyle(side);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-4 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `text-sm font-bold ${st.text}`,
											children: s.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-xs text-slate-400 tabular-nums",
											children: [
												"Máx: ",
												s.maxHistoricalStreak,
												"x · Atual: ",
												s.currentStreak,
												"x"
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "divide-y divide-slate-800/70 text-xs",
										children: s.byLength.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "py-1.5 flex items-center justify-between gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-slate-300",
													children: b.label
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-slate-400 tabular-nums",
													children: [
														b.occurrences,
														"x (",
														b.endedCount,
														" fim)"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-[11px] text-slate-400 tabular-nums",
													children: [
														"Az:",
														b.followedBy.P,
														" Vm:",
														b.followedBy.B,
														" Am:",
														b.followedBy.T
													]
												})
											]
										}, b.label))
									})]
								}, side);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "text-base font-semibold text-slate-100 flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "h-4 w-4 text-blue-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Padrões de Repetição, Ping-Pong e Blocos Descobertos" })]
						}), patterns.discoveredPatterns.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-400",
							children: "Carregue ou registe pelo menos 4 jogadas para identificar repetições e blocos."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-slate-800 text-slate-400",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 pr-3 font-medium",
											children: "Padrão"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 px-3 font-medium",
											children: "Sequência"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 px-3 font-medium text-right",
											children: "Vezes"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 px-3 font-medium text-right",
											children: "% Freq."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 px-3 font-medium",
											children: "Próximo Mais Frequente"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2 pl-3 font-medium text-right",
											children: "Confiança"
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-800/70",
									children: patterns.discoveredPatterns.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-3 font-medium text-slate-200",
											children: p.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-3 font-mono text-amber-300",
											children: p.sequence
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-3 text-right font-mono tabular-nums",
											children: p.occurrences
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-2 px-3 text-right font-mono tabular-nums",
											children: [p.repeatRatePct.toFixed(1), "%"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-3 font-mono text-slate-300",
											children: p.sampleSufficient && p.mostFrequentNext ? `${formatOutcomeShort(p.mostFrequentNext)} (Az:${p.nextCounts.P} Vm:${p.nextCounts.B} Am:${p.nextCounts.T})` : "Amostra em recolha"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pl-3 text-right font-mono text-slate-300",
											children: p.confidenceLabel
										})
									] }, p.id))
								})]
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-base font-semibold text-slate-100 flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-4 w-4 text-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Análise de Empate — Amarelo (Geral e Cobertura Dupla)" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs text-amber-300 tabular-nums",
									children: [
										"Referência teórica (2d6 vs 2d6): ",
										ties.theoreticalTieRatePct.toFixed(2),
										"%"
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Sem Amarelo há"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums",
											children: [ties.roundsSinceLastTie, " jog."]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Taxa Observada"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-lg font-bold text-slate-100 tabular-nums",
											children: [
												ties.observedTieRatePct.toFixed(1),
												"% (",
												ties.totalTies,
												"/",
												ties.totalRounds,
												")"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Intervalo Médio / Máx"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-lg font-bold text-slate-100 tabular-nums",
											children: [
												ties.meanInterval !== null ? ties.meanInterval.toFixed(1) : "—",
												" / ",
												ties.maxInterval
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Últimas 50 / 100"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-sm font-bold text-slate-100 tabular-nums",
											children: [
												ties.last50TiePct.toFixed(1),
												"% / ",
												ties.last100TiePct.toFixed(1),
												"%"
											]
										})]
									})
								]
							}),
							ties.alerts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: ties.alerts.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-bold",
										children: a.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-amber-100/80",
										children: a.description
									})] })]
								}, a.code))
							})
						]
					})
				]
			}),
			activeTab === "learning" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-blue-500/35 bg-[#131924] p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-100",
									children: "Memória Contínua Entre Sessões & Exportação IA (1 Mensagem)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-400 mt-0.5",
									children: "Mesmo ao clicar em Zerar Sessão (0%), todas as frequências e transições [Número, Cor] ficam guardadas para calibrar as próximas sessões."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleCopyOneMessageIa,
										className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer shrink-0",
										children: [copiedPromptMsg ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedPromptMsg ? "Resumo IA Copiado!" : "Copiar Resumo IA (1 Mensagem)" })]
									}), !confirmClearMemory ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setConfirmClearMemory(true),
										className: "inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-300 hover:border-red-500/50 hover:text-red-300 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Limpar Memória Global" })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												onClearPersistentMemory();
												setConfirmClearMemory(false);
											},
											className: "rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer",
											children: "Confirmar Apagar Memória"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setConfirmClearMemory(false),
											className: "rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-300 cursor-pointer",
											children: "Cancelar"
										})]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400 font-sans",
											children: "Jogadas Aprendidas"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-1 text-lg font-bold text-slate-100",
											children: persistentMemory.totalLearnedRounds
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400 font-sans",
											children: "Sessões Acumuladas"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-1 text-lg font-bold text-blue-300",
											children: persistentMemory.sessionsCount
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400 font-sans",
											children: "Histórico Global (Az/Vm)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 text-sm font-bold text-slate-100",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-blue-400",
													children: persistentMemory.outcomeCounts.P
												}),
												" /",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-red-400",
													children: persistentMemory.outcomeCounts.B
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400 font-sans",
											children: "Empates Globais"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-1 text-lg font-bold text-amber-300",
											children: persistentMemory.outcomeCounts.T
										})]
									})
								]
							}),
							topLearnedTransitions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-semibold text-slate-300",
									children: "Transições [Número, Cor] Mais Frequentes na Memória Global:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums",
									children: topLearnedTransitions.map((tr) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] px-3 py-2 flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-200 font-bold",
											children: tr.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-emerald-300",
											children: [
												"→ ",
												formatOutcomeShort(tr.bestOutcome),
												" (",
												tr.bestPct,
												"% · n=",
												tr.total,
												")"
											]
										})]
									}, tr.key))
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-100",
									children: "Estratégias com Aprendizagem Online (Peso Atualizado a Cada Jogada)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-400",
									children: "Estratégias que estão a acertar nesta mesa ganham peso até 2.20× automaticamente; as que falham descem até 0.25×."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleRunLogicTests,
									className: "inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlaskConical, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "TESTAR LÓGICA" })]
								})]
							}),
							testReport && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-slate-700 bg-[#0B0F17] p-4 space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-semibold text-slate-100",
										children: [
											"Testes Automáticos (",
											testReport.executedAt,
											"):",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-emerald-400",
												children: testReport.passed
											}),
											"/",
											testReport.total
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setTestReport(null),
										className: "text-slate-400 underline cursor-pointer",
										children: "Fechar"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 md:grid-cols-3 gap-2 text-xs",
									children: testReport.cases.map((tc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `rounded border p-2.5 ${tc.passed ? "border-emerald-500/30 bg-emerald-500/5" : "border-red-500/40 bg-red-500/10"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between font-semibold text-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tc.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: tc.passed ? "text-emerald-400" : "text-red-400",
												children: tc.passed ? "OK" : "FALHOU"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-slate-400 text-[11px]",
											children: tc.details
										})]
									}, tc.name))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3",
								children: [...strategies.strategies].sort((a, b) => b.adaptiveWeight - a.adaptiveWeight || b.hitRatePct - a.hitRatePct).map((s) => {
									const sigStyle = outcomeStyle(s.currentSignal.suggestion);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-4 space-y-2 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-semibold text-slate-100",
													children: s.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `font-mono text-[11px] font-bold px-2 py-0.5 rounded border shrink-0 ${sigStyle.soft}`,
													children: s.currentSignal.active ? formatOutcomeShort(s.currentSignal.suggestion) : "INATIVA"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-400 text-[11px]",
												children: s.description
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] text-slate-300",
												children: s.currentSignal.reason
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between border-t border-slate-800 pt-2 font-mono tabular-nums",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-amber-300 font-bold",
														children: [
															"Peso: ",
															s.adaptiveWeight.toFixed(2),
															"×"
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-slate-400",
														children: [
															"Últ.25: ",
															s.recent25HitRatePct.toFixed(0),
															"% (",
															s.recent25Samples,
															")"
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: s.suggestionsCount === 0 ? "text-slate-500" : s.hitRatePct >= 48 ? "text-emerald-400 font-bold" : "text-slate-200 font-bold",
														children: [
															s.hitRatePct.toFixed(1),
															"% (",
															s.hits,
															"/",
															s.suggestionsCount,
															")"
														]
													})
												]
											})
										]
									}, s.id);
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-100",
									children: "Auditoria de Erros, Calibração Brier & Desempenho Real"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-400",
									children: "Apostas reais e previsões ao vivo são mantidas separadas da simulação sobre o histórico importado da mesa."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs text-slate-400 tabular-nums",
									children: [
										"Processamento: ",
										analysis.analysisDurationMs.toFixed(1),
										" ms"
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Apostas Realizadas"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-base font-bold text-emerald-400 tabular-nums",
											children: [
												statistics.placedBets.hits,
												"/",
												statistics.placedBets.suggestions,
												" (",
												statistics.placedBets.hitRatePct.toFixed(1),
												"%)"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Backtest Histórico (Separado)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-base font-bold text-blue-300 tabular-nums",
											children: [
												statistics.historicalBacktest.hits,
												"/",
												statistics.historicalBacktest.suggestions,
												" (",
												statistics.historicalBacktest.hitRatePct.toFixed(1),
												"%)"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Brier Score (Calibração)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-1 font-mono text-base font-bold text-slate-100 tabular-nums",
											children: learning.brierScore !== null ? learning.brierScore.toFixed(4) : "—"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Fator Autocorreção"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-base font-bold text-amber-300 tabular-nums",
											children: [learning.calibrationDampingFactor.toFixed(2), "×"]
										})]
									})
								]
							}),
							learning.topFailureCauses.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-semibold text-slate-300",
									children: "Principais Causas de Erro Identificadas:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2 text-[11px]",
									children: learning.topFailureCauses.map((fc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "rounded border border-red-500/35 bg-red-950/20 px-2.5 py-1 text-red-200",
										children: [
											fc.cause,
											" (",
											fc.count,
											"×)"
										]
									}, fc.cause))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "overflow-x-auto",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-semibold text-slate-300 mb-2",
										children: "Faixas de Calibração (Previsto vs Real Ao Vivo)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "w-full text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-b border-slate-800 text-slate-400",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 pr-2 font-medium",
													children: "Faixa"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 px-2 font-medium text-right",
													children: "Qtd"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 px-2 font-medium text-right",
													children: "Prev. Média"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 px-2 font-medium text-right",
													children: "Acerto Real"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 pl-2 font-medium text-right",
													children: "Desvio"
												})
											]
										}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-800/70 font-mono tabular-nums",
											children: learning.calibrationBuckets.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 pr-2 text-slate-200",
													children: b.band
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 px-2 text-right text-slate-400",
													children: b.samples
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 px-2 text-right text-slate-300",
													children: b.samples > 0 ? `${b.predictedAvgPct.toFixed(1)}%` : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 px-2 text-right text-emerald-400",
													children: b.samples > 0 ? `${b.actualHitRatePct.toFixed(1)}%` : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-1.5 pl-2 text-right ${b.samples === 0 ? "text-slate-500" : b.calibrationGapPct >= 0 ? "text-emerald-400" : "text-red-400"}`,
													children: b.samples > 0 ? `${b.calibrationGapPct >= 0 ? "+" : ""}${b.calibrationGapPct.toFixed(1)}pp` : "—"
												})
											] }, b.band))
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "overflow-x-auto",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-semibold text-slate-300 mb-2",
										children: "Registo de Auditoria das Últimas Previsões"
									}), learning.recentAuditLog.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: "Ainda sem previsões ao vivo avaliadas nesta sessão."
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "w-full text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-b border-slate-800 text-slate-400",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 pr-2 font-medium",
													children: "#"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 px-2 font-medium",
													children: "Aposta"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 px-2 font-medium text-right",
													children: "Prob."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 px-2 font-medium",
													children: "Saiu"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 pl-2 font-medium text-right",
													children: "Brier"
												})
											]
										}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-800/70 font-mono tabular-nums",
											children: learning.recentAuditLog.slice(0, 8).map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-1.5 pr-2 text-slate-400",
													children: ["#", entry.roundNumber]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 px-2 text-slate-200",
													children: entry.predictedLabel
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-1.5 px-2 text-right text-slate-300",
													children: [entry.assignedProbPct.toFixed(1), "%"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: `py-1.5 px-2 font-bold ${entry.hit ? "text-emerald-400" : "text-red-400"}`,
													children: [formatOutcomeShort(entry.actualOutcome), entry.actualWinningTotal ? ` (${entry.actualWinningTotal})` : ""]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 pl-2 text-right text-slate-400",
													children: entry.brierError.toFixed(3)
												})
											] }, `audit-${entry.roundNumber}`))
										})]
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-100",
								children: "Aprendizagem Contínua e Validação Fora da Amostra"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Janela Móvel (Últimas 50)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums",
											children: [
												learning.rolling50HitRatePct.toFixed(1),
												"% (",
												learning.rolling50Samples,
												" am.)"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Geral Walk-Forward"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-lg font-bold text-slate-100 tabular-nums",
											children: [
												learning.overallHitRatePct.toFixed(1),
												"% (",
												learning.overallSamples,
												" am.)"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800 bg-[#0B0F17] p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-400",
											children: "Validação Recente (30% OOS)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums",
											children: [
												learning.outOfSampleHitRatePct.toFixed(1),
												"% (",
												learning.outOfSampleSamples,
												" am.)"
											]
										})]
									})
								]
							}),
							learning.overfitWarning && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200",
								children: learning.overfitWarning
							}),
							learning.dynamicModels.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "border-b border-slate-800 text-slate-400",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2 pr-3 font-medium",
												children: "Micro-Padrão Aprendido"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2 px-3 font-medium",
												children: "Próximo Previsto"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2 px-3 font-medium text-right",
												children: "Treino"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2 px-3 font-medium text-right",
												children: "Validação"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2 pl-3 font-medium text-right",
												children: "Estado"
											})
										]
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-800/70",
										children: learning.dynamicModels.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 pr-3 font-mono text-slate-200",
												children: m.pattern
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-3 font-semibold text-amber-300",
												children: formatOutcomeShort(m.predictedNext)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2 px-3 text-right font-mono tabular-nums",
												children: [
													m.trainHitRatePct.toFixed(1),
													"% (n=",
													m.trainSupport,
													")"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2 px-3 text-right font-mono tabular-nums",
												children: [
													m.validationHitRatePct.toFixed(1),
													"% (n=",
													m.validationSupport,
													")"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 pl-3 text-right font-mono",
												children: m.beatsBaseline ? "VALIDADA" : "EM TESTE"
											})
										] }, m.id))
									})]
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-100",
									children: "Histórico da Mesa e Cópia de Segurança"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-400",
									children: "Armazenamento local offline automático (IndexedDB + localStorage)."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: handleDownloadBackupJson,
											className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Backup JSON" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: handleDownloadCsv,
											className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Exportar CSV" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: backupInputRef,
											type: "file",
											accept: ".json,application/json",
											onChange: handleRestoreBackup,
											className: "hidden"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => backupInputRef.current?.click(),
											className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Restaurar" })]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: dateFrom,
										onChange: (e) => setDateFrom(e.target.value),
										"aria-label": "Data inicial",
										className: "rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-slate-200"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: dateTo,
										onChange: (e) => setDateTo(e.target.value),
										"aria-label": "Data final",
										className: "rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-slate-200"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: outcomeFilter,
										onChange: (e) => setOutcomeFilter(e.target.value),
										className: "rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-slate-200",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ALL",
												children: "Todas as Cores"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "P",
												children: "Azul (Jogador)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "B",
												children: "Vermelho (Banca)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "T",
												children: "Amarelo (Empate)"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: patternQuery,
											onChange: (e) => setPatternQuery(e.target.value),
											placeholder: "Pesquisar sequência (ex: B-P-B)",
											className: "w-full rounded-lg border border-slate-700 bg-[#0B0F17] pl-8 pr-3 py-1.5 text-slate-200"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto max-h-80 overflow-y-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "sticky top-0 bg-[#131924]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-b border-slate-800 text-slate-400",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 pr-3 font-medium",
													children: "#"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 font-medium",
													children: "Saiu"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 font-medium",
													children: "Aposta Sugerida"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 px-3 font-medium",
													children: "Resultado"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 pl-3 font-medium",
													children: "Origem"
												})
											]
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-800/70",
										children: filteredHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											colSpan: 5,
											className: "py-6 text-center text-slate-500",
											children: "Nenhum registo encontrado."
										}) }) : filteredHistory.slice(0, 200).map((r) => {
											const bet = r.predictionBefore?.recommendedBet ?? r.predictionBefore?.suggestion ?? "NONE";
											const isHit = bet !== "NONE" && (bet === "PT" ? r.outcome === "P" || r.outcome === "T" : bet === "BT" ? r.outcome === "B" || r.outcome === "T" : bet === r.outcome);
											const st = outcomeStyle(r.outcome);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 pr-3 font-mono tabular-nums text-slate-400",
													children: r.roundNumber
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 font-bold",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: st.text,
														children: [formatOutcomeShort(r.outcome), r.winningTotal ? ` (${r.winningTotal})` : ""]
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 font-mono text-slate-300",
													children: formatBetOptionLabel(bet)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 font-mono",
													children: bet === "NONE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-500",
														children: "—"
													}) : isHit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-emerald-400 font-bold",
														children: "CERTO"
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-red-400 font-bold",
														children: "ERRADO"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 pl-3 uppercase text-[10px] text-slate-400",
													children: r.source
												})
											] }, r.id);
										})
									})]
								})
							})
						]
					})
				]
			})
		]
	});
};
// src/components/AndroidBuilderTab.tsx
var AndroidBuilderTab = ({ roiTopPct, roiHeightPct }) => {
	const [defaultUrl, setDefaultUrl] = (0, import_react.useState)("https://www.kwanzabet.ao");
	const [copied, setCopied] = (0, import_react.useState)(false);
	const androidFiles = [
		{
			path: "capacitor.config.ts",
			role: "Configuração Capacitor (appName: RoletaVision, appId: com.roletavision.app, webDir: dist)"
		},
		{
			path: "android/",
			role: "Projeto Android gerado com npx cap add android e sincronizado via npx cap sync android"
		},
		{
			path: ".github/workflows/build-apk.yml",
			role: "Compila automaticamente o APK no GitHub Actions e publica em Artifacts (RoletaVision-APK) e Releases"
		},
		{
			path: "android/app/src/main/java/com/roletavision/app/MainActivity.java",
			role: "Activity nativa com ecrã dividido, navegador integrado (WebView) e leitor OCR opcional"
		}
	];
	const handleCopyUrl = () => {
		navigator.clipboard.writeText(defaultUrl);
		setCopied(true);
		setTimeout(() => setCopied(false), 1800);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "lg:col-span-7 space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-[#131924] p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "h-5 w-5 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold text-slate-100",
							children: "Capacitor + Projeto Android Pronto para GitHub → APK"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-sm text-slate-400 leading-relaxed",
						children: [
							"O projeto React + Vite já está empacotado com",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-slate-200",
								children: "Capacitor"
							}),
							" na pasta",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-slate-200",
								children: "android/"
							}),
							" (ID",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-slate-200",
								children: "com.roletavision.app"
							}),
							"), junto com o workflow atualizado em",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-slate-200",
								children: ".github/workflows/build-apk.yml"
							}),
							"."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold text-slate-200",
							children: "Como baixar o APK ou o código no GitHub"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
							className: "space-y-2.5 text-sm text-slate-300",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-xs font-bold text-amber-400 pt-0.5",
										children: "01."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Envie este projeto completo para o seu repositório no",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "GitHub"
										}),
										". Se quiser baixar só o código no computador/telemóvel, clique no botão verde",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Code → Download ZIP"
										}),
										"."
									] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-xs font-bold text-amber-400 pt-0.5",
										children: "02."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Para baixar o instalador ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs text-emerald-400",
											children: "RoletaVision.apk"
										}),
										", abra a aba",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Actions"
										}),
										" no GitHub, clique em",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs",
											children: "Compilar RoletaVision APK"
										}),
										" (ou em",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Run workflow"
										}),
										" se ainda não tiver corrido) e baixe",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs text-emerald-400",
											children: "RoletaVision-APK"
										}),
										" na seção ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Artifacts"
										}),
										" no fundo da página — ou em ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Releases"
										}),
										" na barra lateral direita."
									] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-xs font-bold text-amber-400 pt-0.5",
										children: "03."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Se baixar pelos ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Artifacts"
										}),
										", extraia o",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs",
											children: ".zip"
										}),
										" para obter",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs",
											children: "RoletaVision.apk"
										}),
										" (em",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Releases"
										}),
										" já vem direto em",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs",
											children: ".apk"
										}),
										"). Instale no Android, entre na Kwanzabet (Bac Bo Ao Vivo) pelo navegador interno e toque em",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-100",
											children: "Print"
										}),
										" para enviar a imagem dos resultados anteriores e acompanhar Surf, apostas simples/duplas e as últimas 5 jogadas (com ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs",
											children: "OCR OFF"
										}),
										" por padrão)."
									] })]
								})
							]
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-[#131924] p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 mb-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderGit2, { className: "h-4 w-4 text-emerald-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-100",
						children: "Arquivos Nativos Incluídos no Repositório"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-800/80",
					children: androidFiles.map((file) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-3 first:pt-0 last:pb-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "font-mono text-xs text-amber-300 break-all",
							children: file.path
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-1 text-xs text-slate-400",
							children: file.role
						})]
					}, file.path))
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "lg:col-span-5 space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-[#131924] p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-100",
						children: "Sobre o Link de Acesso (Kwanzabet)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-xs text-slate-400 leading-relaxed",
						children: [
							"Links como ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-slate-300",
								children: "games.kwanzabet.ao/LaunchG..."
							}),
							" ",
							"possuem um token temporário da sua sessão e expiram após algum tempo. Por isso, o navegador integrado inicia em",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-slate-200",
								children: "https://www.kwanzabet.ao"
							}),
							", guarda seus cookies de login e permite colar qualquer link direto quando quiser."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs text-slate-400 mb-1.5",
							children: "URL inicial padrão do navegador integrado"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "url",
								value: defaultUrl,
								onChange: (e) => setDefaultUrl(e.target.value),
								className: "flex-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleCopyUrl,
								className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
								children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copied ? "Copiado" : "Copiar" })]
							})]
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-[#131924] p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4 text-emerald-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-100",
						children: "Por que não precisa gravar a tela do sistema?"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-xs text-slate-400 leading-relaxed",
					children: [
						"Como o jogo abre dentro do ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-slate-200",
							children: "WebView"
						}),
						" do próprio app, o Android lê o conteúdo da janela internamente sem pop-ups de permissão de gravação, consumindo menos bateria e mantendo os dados privados localmente no SQLite do seu aparelho."
					]
				})]
			})]
		})]
	});
};
// node_modules/@capacitor/core/dist/index.js
/*! Capacitor: https://capacitorjs.com/ - MIT License */
var createCapacitorPlatforms = (win) => {
	const defaultPlatformMap = /* @__PURE__ */ new Map();
	defaultPlatformMap.set("web", { name: "web" });
	const capPlatforms = win.CapacitorPlatforms || {
		currentPlatform: { name: "web" },
		platforms: defaultPlatformMap
	};
	const addPlatform = (name, platform) => {
		capPlatforms.platforms.set(name, platform);
	};
	const setPlatform = (name) => {
		if (capPlatforms.platforms.has(name)) capPlatforms.currentPlatform = capPlatforms.platforms.get(name);
	};
	capPlatforms.addPlatform = addPlatform;
	capPlatforms.setPlatform = setPlatform;
	return capPlatforms;
};
var initPlatforms = (win) => win.CapacitorPlatforms = createCapacitorPlatforms(win);
/**
* @deprecated Set `CapacitorCustomPlatform` on the window object prior to runtime executing in the web app instead
*/
var CapacitorPlatforms = /*#__PURE__*/ initPlatforms(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
CapacitorPlatforms.addPlatform;
CapacitorPlatforms.setPlatform;
var ExceptionCode;
(function(ExceptionCode) {
	/**
	* API is not implemented.
	*
	* This usually means the API can't be used because it is not implemented for
	* the current platform.
	*/
	ExceptionCode["Unimplemented"] = "UNIMPLEMENTED";
	/**
	* API is not available.
	*
	* This means the API can't be used right now because:
	*   - it is currently missing a prerequisite, such as network connectivity
	*   - it requires a particular platform or browser version
	*/
	ExceptionCode["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
var CapacitorException = class extends Error {
	constructor(message, code, data) {
		super(message);
		this.message = message;
		this.code = code;
		this.data = data;
	}
};
var getPlatformId = (win) => {
	var _a, _b;
	if (win === null || win === void 0 ? void 0 : win.androidBridge) return "android";
	else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) return "ios";
	else return "web";
};
var createCapacitor = (win) => {
	var _a, _b, _c, _d, _e;
	const capCustomPlatform = win.CapacitorCustomPlatform || null;
	const cap = win.Capacitor || {};
	const Plugins = cap.Plugins = cap.Plugins || {};
	/**
	* @deprecated Use `capCustomPlatform` instead, default functions like registerPlugin will function with the new object.
	*/
	const capPlatforms = win.CapacitorPlatforms;
	const defaultGetPlatform = () => {
		return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
	};
	const getPlatform = ((_a = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _a === void 0 ? void 0 : _a.getPlatform) || defaultGetPlatform;
	const defaultIsNativePlatform = () => getPlatform() !== "web";
	const isNativePlatform = ((_b = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _b === void 0 ? void 0 : _b.isNativePlatform) || defaultIsNativePlatform;
	const defaultIsPluginAvailable = (pluginName) => {
		const plugin = registeredPlugins.get(pluginName);
		if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) return true;
		if (getPluginHeader(pluginName)) return true;
		return false;
	};
	const isPluginAvailable = ((_c = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _c === void 0 ? void 0 : _c.isPluginAvailable) || defaultIsPluginAvailable;
	const defaultGetPluginHeader = (pluginName) => {
		var _a;
		return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
	};
	const getPluginHeader = ((_d = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _d === void 0 ? void 0 : _d.getPluginHeader) || defaultGetPluginHeader;
	const handleError = (err) => win.console.error(err);
	const pluginMethodNoop = (_target, prop, pluginName) => {
		return Promise.reject(`${pluginName} does not have an implementation of "${prop}".`);
	};
	const registeredPlugins = /* @__PURE__ */ new Map();
	const defaultRegisterPlugin = (pluginName, jsImplementations = {}) => {
		const registeredPlugin = registeredPlugins.get(pluginName);
		if (registeredPlugin) {
			console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
			return registeredPlugin.proxy;
		}
		const platform = getPlatform();
		const pluginHeader = getPluginHeader(pluginName);
		let jsImplementation;
		const loadPluginImplementation = async () => {
			if (!jsImplementation && platform in jsImplementations) jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
			else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
			return jsImplementation;
		};
		const createPluginMethod = (impl, prop) => {
			var _a, _b;
			if (pluginHeader) {
				const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
				if (methodHeader) {
					if (methodHeader.rtype === "promise") return (options) => cap.nativePromise(pluginName, prop.toString(), options);
					else return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
				} else if (impl) return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
			} else if (impl) return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
			else throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
		};
		const createPluginMethodWrapper = (prop) => {
			let remove;
			const wrapper = (...args) => {
				const p = loadPluginImplementation().then((impl) => {
					const fn = createPluginMethod(impl, prop);
					if (fn) {
						const p = fn(...args);
						remove = p === null || p === void 0 ? void 0 : p.remove;
						return p;
					} else throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
				});
				if (prop === "addListener") p.remove = async () => remove();
				return p;
			};
			wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
			Object.defineProperty(wrapper, "name", {
				value: prop,
				writable: false,
				configurable: false
			});
			return wrapper;
		};
		const addListener = createPluginMethodWrapper("addListener");
		const removeListener = createPluginMethodWrapper("removeListener");
		const addListenerNative = (eventName, callback) => {
			const call = addListener({ eventName }, callback);
			const remove = async () => {
				const callbackId = await call;
				removeListener({
					eventName,
					callbackId
				}, callback);
			};
			const p = new Promise((resolve) => call.then(() => resolve({ remove })));
			p.remove = async () => {
				console.warn(`Using addListener() without 'await' is deprecated.`);
				await remove();
			};
			return p;
		};
		const proxy = new Proxy({}, { get(_, prop) {
			switch (prop) {
				case "$$typeof": return;
				case "toJSON": return () => ({});
				case "addListener": return pluginHeader ? addListenerNative : addListener;
				case "removeListener": return removeListener;
				default: return createPluginMethodWrapper(prop);
			}
		} });
		Plugins[pluginName] = proxy;
		registeredPlugins.set(pluginName, {
			name: pluginName,
			proxy,
			platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
		});
		return proxy;
	};
	const registerPlugin = ((_e = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _e === void 0 ? void 0 : _e.registerPlugin) || defaultRegisterPlugin;
	if (!cap.convertFileSrc) cap.convertFileSrc = (filePath) => filePath;
	cap.getPlatform = getPlatform;
	cap.handleError = handleError;
	cap.isNativePlatform = isNativePlatform;
	cap.isPluginAvailable = isPluginAvailable;
	cap.pluginMethodNoop = pluginMethodNoop;
	cap.registerPlugin = registerPlugin;
	cap.Exception = CapacitorException;
	cap.DEBUG = !!cap.DEBUG;
	cap.isLoggingEnabled = !!cap.isLoggingEnabled;
	cap.platform = cap.getPlatform();
	cap.isNative = cap.isNativePlatform();
	return cap;
};
var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
var Capacitor = /*#__PURE__*/ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
var registerPlugin = Capacitor.registerPlugin;
Capacitor.Plugins;
/**
* Base class web plugins should extend.
*/
var WebPlugin = class {
	constructor(config) {
		this.listeners = {};
		this.retainedEventArguments = {};
		this.windowListeners = {};
		if (config) {
			console.warn(`Capacitor WebPlugin "${config.name}" config object was deprecated in v3 and will be removed in v4.`);
			this.config = config;
		}
	}
	addListener(eventName, listenerFunc) {
		let firstListener = false;
		if (!this.listeners[eventName]) {
			this.listeners[eventName] = [];
			firstListener = true;
		}
		this.listeners[eventName].push(listenerFunc);
		const windowListener = this.windowListeners[eventName];
		if (windowListener && !windowListener.registered) this.addWindowListener(windowListener);
		if (firstListener) this.sendRetainedArgumentsForEvent(eventName);
		const remove = async () => this.removeListener(eventName, listenerFunc);
		return Promise.resolve({ remove });
	}
	async removeAllListeners() {
		this.listeners = {};
		for (const listener in this.windowListeners) this.removeWindowListener(this.windowListeners[listener]);
		this.windowListeners = {};
	}
	notifyListeners(eventName, data, retainUntilConsumed) {
		const listeners = this.listeners[eventName];
		if (!listeners) {
			if (retainUntilConsumed) {
				let args = this.retainedEventArguments[eventName];
				if (!args) args = [];
				args.push(data);
				this.retainedEventArguments[eventName] = args;
			}
			return;
		}
		listeners.forEach((listener) => listener(data));
	}
	hasListeners(eventName) {
		return !!this.listeners[eventName].length;
	}
	registerWindowListener(windowEventName, pluginEventName) {
		this.windowListeners[pluginEventName] = {
			registered: false,
			windowEventName,
			pluginEventName,
			handler: (event) => {
				this.notifyListeners(pluginEventName, event);
			}
		};
	}
	unimplemented(msg = "not implemented") {
		return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
	}
	unavailable(msg = "not available") {
		return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
	}
	async removeListener(eventName, listenerFunc) {
		const listeners = this.listeners[eventName];
		if (!listeners) return;
		const index = listeners.indexOf(listenerFunc);
		this.listeners[eventName].splice(index, 1);
		if (!this.listeners[eventName].length) this.removeWindowListener(this.windowListeners[eventName]);
	}
	addWindowListener(handle) {
		window.addEventListener(handle.windowEventName, handle.handler);
		handle.registered = true;
	}
	removeWindowListener(handle) {
		if (!handle) return;
		window.removeEventListener(handle.windowEventName, handle.handler);
		handle.registered = false;
	}
	sendRetainedArgumentsForEvent(eventName) {
		const args = this.retainedEventArguments[eventName];
		if (!args) return;
		delete this.retainedEventArguments[eventName];
		args.forEach((arg) => {
			this.notifyListeners(eventName, arg);
		});
	}
};
/******** END WEB VIEW PLUGIN ********/
/******** COOKIES PLUGIN ********/
/**
* Safely web encode a string value (inspired by js-cookie)
* @param str The string value to encode
*/
var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
/**
* Safely web decode a string value (inspired by js-cookie)
* @param str The string value to decode
*/
var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
var CapacitorCookiesPluginWeb = class extends WebPlugin {
	async getCookies() {
		const cookies = document.cookie;
		const cookieMap = {};
		cookies.split(";").forEach((cookie) => {
			if (cookie.length <= 0) return;
			let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
			key = decode(key).trim();
			value = decode(value).trim();
			cookieMap[key] = value;
		});
		return cookieMap;
	}
	async setCookie(options) {
		try {
			const encodedKey = encode(options.key);
			const encodedValue = encode(options.value);
			const expires = `; expires=${(options.expires || "").replace("expires=", "")}`;
			const path = (options.path || "/").replace("path=", "");
			const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
			document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async deleteCookie(options) {
		try {
			document.cookie = `${options.key}=; Max-Age=0`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearCookies() {
		try {
			const cookies = document.cookie.split(";") || [];
			for (const cookie of cookies) document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearAllCookies() {
		try {
			await this.clearCookies();
		} catch (error) {
			return Promise.reject(error);
		}
	}
};
registerPlugin("CapacitorCookies", { web: () => new CapacitorCookiesPluginWeb() });
/**
* Read in a Blob value and return it as a base64 string
* @param blob The blob value to convert to a base64 string
*/
var readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => {
		const base64String = reader.result;
		resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
	};
	reader.onerror = (error) => reject(error);
	reader.readAsDataURL(blob);
});
/**
* Normalize an HttpHeaders map by lowercasing all of the values
* @param headers The HttpHeaders object to normalize
*/
var normalizeHttpHeaders = (headers = {}) => {
	const originalKeys = Object.keys(headers);
	return Object.keys(headers).map((k) => k.toLocaleLowerCase()).reduce((acc, key, index) => {
		acc[key] = headers[originalKeys[index]];
		return acc;
	}, {});
};
/**
* Builds a string of url parameters that
* @param params A map of url parameters
* @param shouldEncode true if you should encodeURIComponent() the values (true by default)
*/
var buildUrlParams = (params, shouldEncode = true) => {
	if (!params) return null;
	return Object.entries(params).reduce((accumulator, entry) => {
		const [key, value] = entry;
		let encodedValue;
		let item;
		if (Array.isArray(value)) {
			item = "";
			value.forEach((str) => {
				encodedValue = shouldEncode ? encodeURIComponent(str) : str;
				item += `${key}=${encodedValue}&`;
			});
			item.slice(0, -1);
		} else {
			encodedValue = shouldEncode ? encodeURIComponent(value) : value;
			item = `${key}=${encodedValue}`;
		}
		return `${accumulator}&${item}`;
	}, "").substr(1);
};
/**
* Build the RequestInit object based on the options passed into the initial request
* @param options The Http plugin options
* @param extra Any extra RequestInit values
*/
var buildRequestInit = (options, extra = {}) => {
	const output = Object.assign({
		method: options.method || "GET",
		headers: options.headers
	}, extra);
	const type = normalizeHttpHeaders(options.headers)["content-type"] || "";
	if (typeof options.data === "string") output.body = options.data;
	else if (type.includes("application/x-www-form-urlencoded")) {
		const params = new URLSearchParams();
		for (const [key, value] of Object.entries(options.data || {})) params.set(key, value);
		output.body = params.toString();
	} else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
		const form = new FormData();
		if (options.data instanceof FormData) options.data.forEach((value, key) => {
			form.append(key, value);
		});
		else for (const key of Object.keys(options.data)) form.append(key, options.data[key]);
		output.body = form;
		const headers = new Headers(output.headers);
		headers.delete("content-type");
		output.headers = headers;
	} else if (type.includes("application/json") || typeof options.data === "object") output.body = JSON.stringify(options.data);
	return output;
};
var CapacitorHttpPluginWeb = class extends WebPlugin {
	/**
	* Perform an Http request given a set of options
	* @param options Options to build the HTTP request
	*/
	async request(options) {
		const requestInit = buildRequestInit(options, options.webFetchExtra);
		const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
		const url = urlParams ? `${options.url}?${urlParams}` : options.url;
		const response = await fetch(url, requestInit);
		const contentType = response.headers.get("content-type") || "";
		let { responseType = "text" } = response.ok ? options : {};
		if (contentType.includes("application/json")) responseType = "json";
		let data;
		let blob;
		switch (responseType) {
			case "arraybuffer":
			case "blob":
				blob = await response.blob();
				data = await readBlobAsBase64(blob);
				break;
			case "json":
				data = await response.json();
				break;
			default: data = await response.text();
		}
		const headers = {};
		response.headers.forEach((value, key) => {
			headers[key] = value;
		});
		return {
			data,
			headers,
			status: response.status,
			url: response.url
		};
	}
	/**
	* Perform an Http GET request given a set of options
	* @param options Options to build the HTTP request
	*/
	async get(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
	}
	/**
	* Perform an Http POST request given a set of options
	* @param options Options to build the HTTP request
	*/
	async post(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
	}
	/**
	* Perform an Http PUT request given a set of options
	* @param options Options to build the HTTP request
	*/
	async put(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
	}
	/**
	* Perform an Http PATCH request given a set of options
	* @param options Options to build the HTTP request
	*/
	async patch(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
	}
	/**
	* Perform an Http DELETE request given a set of options
	* @param options Options to build the HTTP request
	*/
	async delete(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
	}
};
registerPlugin("CapacitorHttp", { web: () => new CapacitorHttpPluginWeb() });
// src/plugins/browserScanner.ts
var BrowserScanner = registerPlugin("BrowserScanner");
function isNativeAndroidApp() {
	return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}
// src/App.tsx
var STORAGE_KEY_BASE_COUNT = "roletavision_bacbo_base_count_v1";
var STORAGE_KEY_BROWSER_URL = "roletavision_bacbo_browser_url_v1";
var SPLIT_PRESETS = [
	.56,
	.45,
	.66
];
var SAMPLE_BACBO_ITEMS = [
	{
		outcome: "P",
		total: 8
	},
	{
		outcome: "P",
		total: 9
	},
	{
		outcome: "B",
		total: 10
	},
	{
		outcome: "P",
		total: 7
	},
	{
		outcome: "B",
		total: 8
	},
	{
		outcome: "P",
		total: 9
	},
	{
		outcome: "T",
		total: 7
	},
	{
		outcome: "B",
		total: 10
	},
	{
		outcome: "B",
		total: 11
	},
	{
		outcome: "B",
		total: 9
	},
	{
		outcome: "P",
		total: 8
	},
	{
		outcome: "P",
		total: 10
	},
	{
		outcome: "B",
		total: 9
	},
	{
		outcome: "P",
		total: 7
	},
	{
		outcome: "P",
		total: 11
	},
	{
		outcome: "T",
		total: 6
	},
	{
		outcome: "P",
		total: 9
	},
	{
		outcome: "P",
		total: 10
	},
	{
		outcome: "B",
		total: 8
	},
	{
		outcome: "P",
		total: 10
	},
	{
		outcome: "B",
		total: 9
	},
	{
		outcome: "B",
		total: 11
	},
	{
		outcome: "B",
		total: 10
	},
	{
		outcome: "B",
		total: 8
	},
	{
		outcome: "T",
		total: 8
	},
	{
		outcome: "B",
		total: 9
	},
	{
		outcome: "P",
		total: 10
	},
	{
		outcome: "P",
		total: 8
	},
	{
		outcome: "P",
		total: 11
	},
	{
		outcome: "P",
		total: 9
	},
	{
		outcome: "P",
		total: 10
	},
	{
		outcome: "P",
		total: 7
	}
];
function betBadgeClass(bet) {
	if (bet === "P") return "border-blue-400/60 bg-blue-600 text-white";
	if (bet === "B") return "border-red-400/60 bg-[#B91C1C] text-white";
	if (bet === "T") return "border-amber-400/60 bg-amber-600 text-white";
	if (bet === "PT") return "border-amber-400/60 bg-gradient-to-r from-blue-600 to-amber-600 text-white";
	if (bet === "BT") return "border-amber-400/60 bg-gradient-to-r from-[#B91C1C] to-amber-600 text-white";
	return "border-slate-700 bg-slate-800 text-slate-300";
}
function App() {
	const [activeTab, setActiveTab] = (0, import_react.useState)("live");
	const isAndroidApk = isNativeAndroidApp();
	const [nativeBrowserOpen, setNativeBrowserOpen] = (0, import_react.useState)(false);
	const [splitPresetIdx, setSplitPresetIdx] = (0, import_react.useState)(0);
	const [showPreloadPanel, setShowPreloadPanel] = (0, import_react.useState)(false);
	const [browserUrlInput, setBrowserUrlInput] = (0, import_react.useState)(() => {
		try {
			return localStorage.getItem(STORAGE_KEY_BROWSER_URL) || "https://www.kwanzabet.ao";
		} catch {
			return "https://www.kwanzabet.ao";
		}
	});
	const [browserNotice, setBrowserNotice] = (0, import_react.useState)(null);
	const [bacboScanMode, setBacboScanMode] = (0, import_react.useState)("auto");
	const [rounds, setRounds] = (0, import_react.useState)(() => loadRoundsSync());
	const [persistentMemory, setPersistentMemory] = (0, import_react.useState)(() => loadPersistentMemorySync());
	const [bankrollConfig, setBankrollConfig] = (0, import_react.useState)(() => loadBankrollConfigSync());
	const [splitWinningNum, setSplitWinningNum] = (0, import_react.useState)(null);
	const [splitCountBet, setSplitCountBet] = (0, import_react.useState)(true);
	const [baseCount, setBaseCount] = (0, import_react.useState)(() => {
		try {
			const saved = Number(localStorage.getItem(STORAGE_KEY_BASE_COUNT) || "0");
			return Number.isFinite(saved) && saved >= 0 ? saved : 0;
		} catch {
			return 0;
		}
	});
	const [lastLiveResultAt, setLastLiveResultAt] = (0, import_react.useState)(null);
	const [cycleNowMs, setCycleNowMs] = (0, import_react.useState)(() => Date.now());
	const [scanDebug, setScanDebug] = (0, import_react.useState)({
		lastReadTime: "--:--:--",
		lastOutcomeLabel: "Aguardando leitura",
		lastReadMs: null,
		consecutiveFailures: 0
	});
	const [splitUploadOpen, setSplitUploadOpen] = (0, import_react.useState)(false);
	const [splitBatchText, setSplitBatchText] = (0, import_react.useState)("");
	const [splitUploadStatus, setSplitUploadStatus] = (0, import_react.useState)(null);
	const splitFileInputRef = (0, import_react.useRef)(null);
	const roundsRef = (0, import_react.useRef)(rounds);
	roundsRef.current = rounds;
	const persistentMemoryRef = (0, import_react.useRef)(persistentMemory);
	persistentMemoryRef.current = persistentMemory;
	const bankrollRef = (0, import_react.useRef)(bankrollConfig);
	bankrollRef.current = bankrollConfig;
	(0, import_react.useEffect)(() => {
		let active = true;
		loadRoundsFromIndexedDb().then((idbRounds) => {
			if (!active || !idbRounds || idbRounds.length === 0) return;
			setRounds((curr) => idbRounds.length > curr.length ? idbRounds : curr);
		});
		return () => {
			active = false;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		saveRounds(rounds);
	}, [rounds]);
	(0, import_react.useEffect)(() => {
		try {
			localStorage.setItem(STORAGE_KEY_BASE_COUNT, String(baseCount));
		} catch {}
	}, [baseCount]);
	(0, import_react.useEffect)(() => {
		try {
			localStorage.setItem(STORAGE_KEY_BROWSER_URL, browserUrlInput);
		} catch {}
	}, [browserUrlInput]);
	(0, import_react.useEffect)(() => {
		saveBankrollConfig(bankrollConfig);
	}, [bankrollConfig]);
	(0, import_react.useEffect)(() => {
		if (!lastLiveResultAt) return;
		const id = window.setInterval(() => {
			setCycleNowMs(Date.now());
		}, 1e3);
		return () => window.clearInterval(id);
	}, [lastLiveResultAt]);
	const analysis = (0, import_react.useMemo)(() => analyzeBacBoEngine(rounds, null, {
		corteMinimoPct: bankrollConfig.corteMinimoPct,
		maxGale: bankrollConfig.maxGale,
		tieProtectionPct: bankrollConfig.tieProtectionPct,
		persistentMemory
	}), [
		rounds,
		bankrollConfig.corteMinimoPct,
		bankrollConfig.maxGale,
		bankrollConfig.tieProtectionPct,
		persistentMemory
	]);
	const analysisRef = (0, import_react.useRef)(analysis);
	analysisRef.current = analysis;
	(0, import_react.useEffect)(() => {
		if (!isAndroidApk) return;
		BrowserScanner.setGameMode({ mode: "bacbo" });
		let mounted = true;
		const setupListeners = async () => {
			const bacboSub = await BrowserScanner.addListener("bacboDetected", (event) => {
				if (!mounted || !Array.isArray(event.itemsNewestFirst)) return;
				const result = processNativeBacBoDetection(event.itemsNewestFirst, Boolean(event.isFullPlate), roundsRef.current, analysisRef.current.currentSnapshot);
				const now = Date.now();
				setScanDebug((prev) => ({
					lastReadTime: new Date(now).toLocaleTimeString("pt-PT"),
					lastOutcomeLabel: result.lastDetectedSummary,
					lastReadMs: now,
					consecutiveFailures: result.newRecords.length > 0 ? 0 : prev.consecutiveFailures
				}));
				if (result.newRecords.length > 0) {
					const prevList = roundsRef.current;
					setRounds((prev) => [...prev, ...result.newRecords]);
					setLastLiveResultAt(now);
					setCycleNowMs(now);
					let mem = persistentMemoryRef.current;
					let prevR = prevList.length > 0 ? prevList[prevList.length - 1] : null;
					const activeSigs = analysisRef.current.strategies.strategies.map((s) => s.currentSignal);
					for (const rec of result.newRecords) {
						mem = updatePersistentMemoryWithRound(mem, rec, prevR, activeSigs);
						prevR = rec;
					}
					setPersistentMemory(mem);
					const firstRec = result.newRecords[0];
					const cfg = bankrollRef.current;
					const delta = computeRoundBankrollDelta(cfg, analysisRef.current.strategies.recommendedBet, firstRec.outcome, firstRec.winningTotal);
					if (delta !== 0) {
						const nextBanca = Math.max(0, Number((cfg.bancaAtual + delta).toFixed(2)));
						const plan = computeBankrollPlan(cfg);
						const hitGreen = cfg.autoGordura && nextBanca >= plan.metaStopGreenValor;
						setBankrollConfig((prevCfg) => ({
							...prevCfg,
							bancaAtual: nextBanca,
							operandoGordura: prevCfg.operandoGordura || hitGreen
						}));
					}
				}
			});
			const visSub = await BrowserScanner.addListener("browserVisibilityChanged", (event) => {
				if (mounted) setNativeBrowserOpen(Boolean(event.visible));
			});
			const telSub = await BrowserScanner.addListener("scanTelemetry", (event) => {
				if (!mounted) return;
				setScanDebug((prev) => ({
					...prev,
					lastReadMs: typeof event.elapsedMs === "number" ? event.elapsedMs : prev.lastReadMs,
					consecutiveFailures: typeof event.consecutiveFailures === "number" ? event.consecutiveFailures : prev.consecutiveFailures
				}));
			});
			return () => {
				bacboSub.remove();
				visSub.remove();
				telSub.remove();
			};
		};
		const cleanupPromise = setupListeners();
		return () => {
			mounted = false;
			cleanupPromise.then((fn) => fn && fn());
		};
	}, [isAndroidApk]);
	const sessionCount = Math.max(0, rounds.length - Math.min(baseCount, rounds.length));
	const handleAddRound = (input) => {
		const res = validateAndBuildBacBoRound(input, rounds, input.source === "import" ? null : analysis.currentSnapshot);
		if (!res.valid || !res.record) return {
			valid: false,
			reason: res.reason ?? "Resultado inválido."
		};
		const prevRound = rounds.length > 0 ? rounds[rounds.length - 1] : null;
		const nextRounds = [...rounds, res.record];
		setRounds(nextRounds);
		const activeSignals = analysis.strategies.strategies.map((s) => s.currentSignal);
		setPersistentMemory((prevMem) => updatePersistentMemoryWithRound(prevMem, res.record, prevRound, input.source === "import" ? void 0 : activeSignals));
		if (input.source !== "import") {
			const now = Date.now();
			setLastLiveResultAt(now);
			setCycleNowMs(now);
			if (res.record.betPlaced) {
				const delta = computeRoundBankrollDelta(bankrollConfig, analysis.strategies.recommendedBet, res.record.outcome, res.record.winningTotal);
				if (delta !== 0) {
					const nextBanca = Math.max(0, Number((bankrollConfig.bancaAtual + delta).toFixed(2)));
					const plan = computeBankrollPlan(bankrollConfig);
					const hitGreen = bankrollConfig.autoGordura && nextBanca >= plan.metaStopGreenValor;
					setBankrollConfig((prevCfg) => ({
						...prevCfg,
						bancaAtual: nextBanca,
						operandoGordura: prevCfg.operandoGordura || hitGreen
					}));
				}
			}
		}
		return { valid: true };
	};
	const handleUndoLast = () => {
		setRounds((prev) => {
			if (prev.length === 0) return prev;
			const next = prev.slice(0, -1);
			setBaseCount((b) => Math.min(b, next.length));
			return next;
		});
	};
	const handleImportRounds = (restored, options) => {
		if (options?.replace !== false) {
			setBaseCount(restored.length);
			setPersistentMemory((prevMem) => learnBatchIntoPersistentMemory(prevMem, restored));
		} else {
			const addedList = restored.slice(rounds.length);
			const added = Math.max(0, restored.length - rounds.length);
			setBaseCount((prev) => Math.min(restored.length, prev + added));
			if (addedList.length > 0) setPersistentMemory((prevMem) => learnBatchIntoPersistentMemory(prevMem, addedList));
		}
		setRounds(restored);
	};
	const handleResetSessionOnly = () => {
		clearAllRounds();
		setRounds([]);
		setBaseCount(0);
		setLastLiveResultAt(null);
		setBankrollConfig((prevCfg) => ({
			...prevCfg,
			bancaInicial: prevCfg.bancaAtual,
			operandoGordura: false
		}));
		setPersistentMemory((prevMem) => incrementPersistentSessionCount(prevMem));
	};
	const handleResetAll = () => {
		clearAllRounds();
		setRounds([]);
		setBaseCount(0);
		setLastLiveResultAt(null);
	};
	const handleClearPersistentMemory = () => {
		setPersistentMemory(clearPersistentMemory());
	};
	const handleLoadSample = () => {
		const built = buildPreSessionBacBoRounds(SAMPLE_BACBO_ITEMS, [], "replace");
		setRounds(built);
		setBaseCount(built.length);
		setPersistentMemory((prevMem) => learnBatchIntoPersistentMemory(prevMem, built));
		setShowPreloadPanel(false);
	};
	const handleChangeBacBoScanMode = async (mode) => {
		setBacboScanMode(mode);
		if (isAndroidApk) await BrowserScanner.setBacBoScanMode({ mode });
	};
	const handleOpenIntegratedBrowser = async () => {
		setBrowserNotice(null);
		if (!isAndroidApk) {
			setBrowserNotice("O navegador integrado em ecrã dividido abre no APK Android (RoletaVision.apk). Na versão Web, carregue o print da grelha de resultados anteriores ou marque os resultados ao vivo nos botões Azul / Amarelo / Vermelho.");
			setShowPreloadPanel(true);
			setActiveTab("live");
			return;
		}
		if (nativeBrowserOpen) await BrowserScanner.closeBrowser();
		else {
			await BrowserScanner.setGameMode({ mode: "bacbo" });
			await BrowserScanner.openBrowser({ url: browserUrlInput });
		}
	};
	const handleCycleSplitRatio = async () => {
		if (!isAndroidApk) return;
		const nextIdx = (splitPresetIdx + 1) % SPLIT_PRESETS.length;
		setSplitPresetIdx(nextIdx);
		await BrowserScanner.setSplitRatio({ browserWeight: SPLIT_PRESETS[nextIdx] });
	};
	const handleToggleAndroidCalibration = async () => {
		if (!isAndroidApk) return;
		await BrowserScanner.toggleCalibration();
	};
	const handleSplitScreenshotUpload = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setSplitUploadStatus("A ler grelha do print...");
		try {
			const scan = await scanBacBoScreenshotImage(file, { fullImage: true });
			if (scan.cells.length === 0) {
				setSplitUploadStatus("Nenhuma bola lida. Tente colar ex: P B T P P.");
				return;
			}
			const mapped = scan.cells.map((c) => ({
				outcome: c.outcome,
				total: c.total
			}));
			const built = buildPreSessionBacBoRounds(mapped, rounds, "replace");
			handleImportRounds(built, { replace: true });
			setSplitUploadStatus(`${mapped.length} resultados carregados na mesa.`);
			setSplitUploadOpen(false);
		} catch {
			setSplitUploadStatus("Erro ao ler imagem.");
		}
	};
	const handleSplitBatchApply = () => {
		const parsed = parseBacBoBatchSequence(splitBatchText);
		if (parsed.items.length === 0) {
			setSplitUploadStatus("Use letras P (Azul), B (Vermelho) e T (Amarelo).");
			return;
		}
		const built = buildPreSessionBacBoRounds(parsed.items, rounds, "replace");
		handleImportRounds(built, { replace: true });
		setSplitBatchText("");
		setSplitUploadOpen(false);
		setSplitUploadStatus(`${parsed.items.length} jogadas carregadas.`);
	};
	if (nativeBrowserOpen) {
		const splitLabel = splitPresetIdx === 0 ? "Tela 56%" : splitPresetIdx === 1 ? "Tela 45%" : "Tela 66%";
		const { strategies, streaks, statistics } = analysis;
		const lastRound = rounds.length > 0 ? rounds[rounds.length - 1] : null;
		const last5Slots = (() => {
			const evals = statistics.last5Evaluations;
			const padded = [];
			for (let i = 0; i < Math.max(0, 5 - evals.length); i++) padded.push(null);
			for (const ev of evals) padded.push(ev);
			return padded;
		})();
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "h-screen overflow-y-auto bg-[#0B0F17] text-slate-100 p-2 space-y-1.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					ref: splitFileInputRef,
					type: "file",
					accept: "image/*",
					onChange: handleSplitScreenshotUpload,
					className: "hidden"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-1 border-b border-slate-800 pb-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 min-w-0 font-mono tabular-nums",
						children: [lastRound && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `inline-flex h-5 min-w-[24px] px-1 items-center justify-center rounded border text-[10px] font-bold text-white ${lastRound.outcome === "P" ? "bg-blue-600 border-blue-400" : lastRound.outcome === "B" ? "bg-[#B91C1C] border-red-400" : "bg-amber-600 border-amber-400"}`,
							children: lastRound.outcome
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-[10px] leading-tight",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-emerald-400 font-semibold",
									children: [
										"Apostas: ",
										statistics.placedBets.hits,
										"/",
										statistics.placedBets.suggestions,
										" (",
										statistics.placedBets.hitRatePct.toFixed(0),
										"%)"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-red-400 font-semibold",
									children: ["Erros: ", statistics.placedBets.misses]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-[9px] text-slate-400",
								children: [
									"Hist: ",
									statistics.importedCount,
									" · Ao Vivo: ",
									statistics.liveCount,
									" · ",
									streaks.surf.status
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1 shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setSplitUploadOpen((v) => !v),
								className: "inline-flex items-center gap-1 rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-slate-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-2.5 w-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Print" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleUndoLast,
								disabled: rounds.length === 0,
								className: "inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200 disabled:opacity-40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "h-2.5 w-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Desfazer" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleResetSessionOnly,
								className: "rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200",
								children: "Zerar 0%"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleCycleSplitRatio,
								className: "inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpDown, { className: "h-2.5 w-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: splitLabel })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleToggleAndroidCalibration,
								className: "inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "h-2.5 w-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mira" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleOpenIntegratedBrowser,
								className: "rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-semibold text-slate-950",
								children: "Painel"
							})
						]
					})]
				}),
				splitUploadOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-md border border-emerald-500/40 bg-[#131924] p-2 space-y-1.5 text-[10px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-emerald-300",
								children: "Carregar Resultados Anteriores"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => splitFileInputRef.current?.click(),
								className: "rounded bg-emerald-500 px-2 py-0.5 font-bold text-slate-950",
								children: "Escolher Print"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: splitBatchText,
								onChange: (e) => setSplitBatchText(e.target.value),
								placeholder: "Ou digite: P B P P T B...",
								className: "flex-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-1 font-mono text-[10px] text-slate-100"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleSplitBatchApply,
								className: "rounded border border-slate-700 bg-slate-800 px-2 py-1 font-semibold text-slate-100",
								children: "Aplicar"
							})]
						}),
						splitUploadStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[10px] text-amber-300",
							children: splitUploadStatus
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-md border border-slate-800 bg-[#131924] p-2 space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `rounded border px-2 py-0.5 text-[11px] font-bold tracking-wide truncate ${betBadgeClass(strategies.recommendedBet)}`,
								children: formatBetOptionLabel(strategies.recommendedBet)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-[10px] font-bold text-slate-200 tabular-nums shrink-0",
								children: [
									strategies.realisticProbPct.toFixed(1),
									"% ±",
									strategies.uncertaintyPct,
									"% ·",
									" ",
									strategies.stakeSplitLabel
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-mono text-amber-300 shrink-0",
							children: streaks.surf.recommendation
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-[10px] text-slate-300 truncate",
						children: streaks.surf.summary
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-5 gap-1",
					children: last5Slots.map((ev, idx) => {
						if (!ev) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded border border-dashed border-slate-800 bg-[#0B0F17] px-1 py-1 text-center text-[9px] text-slate-500",
							children: "—"
						}, `s-empty-${idx}`);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded border px-1 py-1 text-[9px] font-mono tabular-nums ${ev.hit ? "border-emerald-500/50 bg-emerald-950/30 text-emerald-300" : "border-red-500/50 bg-red-950/30 text-red-300"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between font-bold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["#", ev.roundNumber] }), ev.hit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-2.5 w-2.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-2.5 w-2.5 text-red-400" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "truncate text-[8px] text-slate-300",
									children: [
										formatBetOptionShort(ev.predictedBet),
										"→",
										formatOutcomeShort(ev.actualOutcome)
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-[8px]",
									children: ev.hit ? "CERTO" : "ERRADO"
								})
							]
						}, `s-eval-${ev.roundNumber}-${idx}`);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-4 gap-1 font-mono text-[9px] tabular-nums",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded border border-blue-500/30 bg-[#131924] px-1.5 py-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-blue-400 font-bold",
									children: "AZUL"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-emerald-400",
									children: [statistics.byOption.P.hitRatePct.toFixed(0), "% OK"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-red-400",
									children: [statistics.byOption.P.errorRatePct.toFixed(0), "% Err"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded border border-red-500/30 bg-[#131924] px-1.5 py-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-red-400 font-bold",
									children: "VERM."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-emerald-400",
									children: [statistics.byOption.B.hitRatePct.toFixed(0), "% OK"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-red-400",
									children: [statistics.byOption.B.errorRatePct.toFixed(0), "% Err"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded border border-amber-500/30 bg-[#131924] px-1.5 py-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-amber-300 font-bold",
									children: "AMAR."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-emerald-400",
									children: [statistics.byOption.T.hitRatePct.toFixed(0), "% OK"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-red-400",
									children: [statistics.byOption.T.errorRatePct.toFixed(0), "% Err"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded border border-slate-700 bg-[#131924] px-1.5 py-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-slate-200 font-bold",
									children: "DUPLAS"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-blue-300",
									children: [
										"A+E: ",
										statistics.byBetOption.PT.hitRatePct.toFixed(0),
										"%"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-red-300",
									children: [
										"V+E: ",
										statistics.byBetOption.BT.hitRatePct.toFixed(0),
										"%"
									]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-11 gap-0.5",
							children: [
								2,
								3,
								4,
								5,
								6,
								7,
								8,
								9,
								10,
								11,
								12
							].map((n) => {
								const active = splitWinningNum === n;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setSplitWinningNum(active ? null : n),
									className: `rounded border py-1 font-mono text-[9px] font-bold tabular-nums ${active ? "border-amber-400 bg-amber-400 text-slate-950" : "border-slate-700 bg-[#131924] text-slate-300"}`,
									children: n
								}, n);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-[10px] text-slate-300 px-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-1.5 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: splitCountBet && strategies.recommendedBet !== "NONE",
									disabled: strategies.recommendedBet === "NONE",
									onChange: (e) => setSplitCountBet(e.target.checked),
									className: "accent-emerald-500 h-3 w-3"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: strategies.recommendedBet === "NONE" ? "Sem entrada recomendada (só registo)" : "Contar como aposta efetiva" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-slate-400",
								children: [analysis.analysisDurationMs.toFixed(1), "ms"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-3 gap-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										handleAddRound({
											outcome: "P",
											winningTotal: splitWinningNum,
											source: "manual",
											betPlaced: splitCountBet && strategies.recommendedBet !== "NONE"
										});
										setSplitWinningNum(null);
									},
									className: "rounded-md border border-blue-400/50 bg-blue-600/90 py-2 text-xs font-bold text-white active:scale-95",
									children: ["+ AZUL", splitWinningNum !== null ? ` (${splitWinningNum})` : " (P)"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										handleAddRound({
											outcome: "T",
											winningTotal: splitWinningNum,
											source: "manual",
											betPlaced: splitCountBet && strategies.recommendedBet !== "NONE"
										});
										setSplitWinningNum(null);
									},
									className: "rounded-md border border-amber-400/50 bg-amber-600/90 py-2 text-xs font-bold text-white active:scale-95",
									children: ["+ AMAR.", splitWinningNum !== null ? ` (${splitWinningNum})` : " (T)"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										handleAddRound({
											outcome: "B",
											winningTotal: splitWinningNum,
											source: "manual",
											betPlaced: splitCountBet && strategies.recommendedBet !== "NONE"
										});
										setSplitWinningNum(null);
									},
									className: "rounded-md border border-red-400/50 bg-[#B91C1C] py-2 text-xs font-bold text-white active:scale-95",
									children: ["+ VERM.", splitWinningNum !== null ? ` (${splitWinningNum})` : " (B)"]
								})
							]
						})
					]
				})
			]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0F17]/95 backdrop-blur-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 h-16",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						href: "#top",
						onClick: (e) => {
							e.preventDefault();
							setActiveTab("live");
						},
						className: "flex items-center gap-2.5 whitespace-nowrap shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: "/app-icon.png",
								alt: "RoletaVision",
								referrerPolicy: "no-referrer",
								className: "h-8 w-8 rounded-full border border-amber-500/40 object-cover shrink-0"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-lg font-bold tracking-tight text-slate-100",
								children: "RoletaVision"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-medium text-amber-300 hidden sm:inline",
								children: "Bac Bo Ao Vivo"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "hidden md:flex items-center gap-6 text-sm font-medium",
						children: [
							{
								id: "live",
								label: "Mesa ao Vivo"
							},
							{
								id: "patterns",
								label: "Padrões & Surf"
							},
							{
								id: "learning",
								label: "Estratégias & IA"
							},
							{
								id: "android",
								label: "App Android"
							}
						].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setActiveTab(item.id),
							className: `py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${activeTab === item.id ? "border-amber-400 text-slate-100" : "border-transparent text-slate-400 hover:text-slate-200"}`,
							children: item.label
						}, item.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handleOpenIntegratedBrowser,
							className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 sm:px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
							children: isAndroidApk ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-3.5 w-3.5" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline",
									children: "Abrir Navegador"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "sm:hidden",
									children: "Navegador"
								})
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-3.5 w-3.5" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline",
									children: "Carregar Print"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "sm:hidden",
									children: "Print"
								})
							] })
						})
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex md:hidden border-t border-slate-800/80 px-2 overflow-x-auto",
				children: [
					{
						id: "live",
						label: "Mesa"
					},
					{
						id: "patterns",
						label: "Surf & Padrões"
					},
					{
						id: "learning",
						label: "IA"
					},
					{
						id: "android",
						label: "APK"
					}
				].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setActiveTab(item.id),
					className: `flex-1 py-2.5 px-3 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 ${activeTab === item.id ? "border-amber-400 text-slate-100" : "border-transparent text-slate-400"}`,
					children: item.label
				}, item.id))
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-5",
			children: [browserNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: browserNotice }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setBrowserNotice(null),
					className: "text-amber-300 underline shrink-0 self-start sm:self-center cursor-pointer",
					children: "Fechar"
				})]
			}), activeTab === "android" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl border border-slate-800 bg-[#131924] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold text-slate-100",
						children: "Navegador Integrado (Kwanzabet Bac Bo Ao Vivo)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-400 mt-0.5",
						children: "No APK Android, o navegador abre em ecrã dividido acima deste painel para leitura ou marcação rápida."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "url",
							value: browserUrlInput,
							onChange: (e) => setBrowserUrlInput(e.target.value),
							"aria-label": "Endereço da mesa Kwanzabet",
							className: "w-full sm:w-64 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleOpenIntegratedBrowser,
							className: "inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Abrir" })]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AndroidBuilderTab, {
					roiTopPct: 64,
					roiHeightPct: 28
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BacBoDashboard, {
				activeTab,
				rounds,
				sessionCount,
				baseCount,
				analysis,
				roiTopPct: 64,
				roiHeightPct: 28,
				lastLiveResultAt,
				cycleNowMs,
				scanDebug,
				showPreloadPanel,
				onTogglePreloadPanel: (open) => setShowPreloadPanel((prev) => typeof open === "boolean" ? open : !prev),
				onAddRound: handleAddRound,
				onUndoLast: handleUndoLast,
				onImportRounds: handleImportRounds,
				onResetAll: handleResetAll,
				onResetSessionOnly: handleResetSessionOnly,
				onLoadSample: handleLoadSample,
				persistentMemory,
				onClearPersistentMemory: handleClearPersistentMemory,
				bankrollConfig,
				onChangeBankrollConfig: setBankrollConfig,
				bacboScanMode,
				onChangeBacBoScanMode: handleChangeBacBoScanMode
			})]
		})]
	});
}
// src/main.tsx
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {}));
