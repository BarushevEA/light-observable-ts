"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Observable = void 0;
const FunctionLibs_1 = require("./FunctionLibs");
const SubscribeObject_1 = require("./SubscribeObject");
const FilterCollection_1 = require("./FilterCollection");
class Observable {
    subs = [];
    enabled = true;
    killed = false;
    process = 0;
    trash = [];
    filters = new FilterCollection_1.FilterCollection();
    _value;
    constructor(value = null) {
        this._value = value;
    }
    addFilter(errorHandler) {
        if (errorHandler)
            this.filters.addErrorHandler(errorHandler);
        return this.filters;
    }
    disable() {
        this.enabled = false;
    }
    enable() {
        this.enabled = true;
    }
    get isEnable() {
        return this.enabled;
    }
    next(value) {
        if (this.killed || !this.enabled || !this.subs.length)
            return;
        if (!!this.filters.chain.length && !this.filters.processChain(value).isOK)
            return;
        this._value = value;
        try {
            this.process++;
            const subs = this.subs;
            const len = subs.length;
            for (let i = 0; i < len; i++)
                subs[i].send(value);
        }
        finally {
            this.process--;
            if (this.killed && this.process === 0) {
                this.clearDebounceTimers();
                this._value = null;
                this.subs.length = 0;
                this.trash.length = 0;
            }
            else {
                this.trash.length && this.clearTrash();
            }
        }
    }
    of(values) {
        if (this.killed)
            return;
        if (!this.enabled)
            return;
        for (let i = 0; i < values.length; i++)
            this.next(values[i]);
    }
    in(obj) {
        if (this.killed)
            return;
        if (!this.enabled)
            return;
        for (const key in obj) {
            if (Object.hasOwn(obj, key)) {
                this.next([key, obj[key]]);
            }
        }
    }
    clearTrash() {
        if (this.process > 0)
            return;
        const length = this.trash.length;
        for (let i = 0; i < length; i++)
            this.unSubscribe(this.trash[i]);
        this.trash.length = 0;
    }
    unSubscribe(listener) {
        if (this.killed)
            return;
        if ((this.process > 0) && listener) {
            this.trash.push(listener);
            return;
        }
        this.subs && !(0, FunctionLibs_1.deleteFromArray)(this.subs, listener);
    }
    destroy() {
        if (this.killed)
            return;
        this.killed = true;
        if (this.process === 0) {
            this.clearDebounceTimers();
            this._value = null;
            this.subs.length = 0;
        }
    }
    unsubscribeAll() {
        if (this.killed)
            return;
        if (this.process > 0) {
            this.clearDebounceTimers();
            const subs = this.subs;
            for (let i = 0; i < subs.length; i++)
                this.trash.push(subs[i]);
            return;
        }
        this.clearDebounceTimers();
        this.subs.length = 0;
    }
    clearDebounceTimers() {
        const subs = this.subs;
        for (let i = 0; i < subs.length; i++)
            clearTimeout(subs[i].flow.debounceTimer);
    }
    getValue() {
        if (this.killed)
            return undefined;
        return this._value;
    }
    size() {
        if (this.killed)
            return 0;
        return this.subs.length;
    }
    subscribe(observer, errorHandler) {
        const subscribeObject = new SubscribeObject_1.SubscribeObject(this, false);
        if (this.killed || !this.isListener(observer))
            return subscribeObject;
        this.addObserver(subscribeObject, observer, errorHandler);
        return subscribeObject;
    }
    addObserver(subscribeObject, observer, errorHandler) {
        subscribeObject.subscribe(observer, errorHandler);
        this.subs.push(subscribeObject);
    }
    isListener(listener) {
        if (this.killed)
            return false;
        return !!listener;
    }
    pipe() {
        if (this.killed)
            return undefined;
        const subscribeObject = new SubscribeObject_1.SubscribeObject(this, true);
        this.subs.push(subscribeObject);
        return subscribeObject;
    }
    get isDestroyed() {
        return this.killed;
    }
}
exports.Observable = Observable;
