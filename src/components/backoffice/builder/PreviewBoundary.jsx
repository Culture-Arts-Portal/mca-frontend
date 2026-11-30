import { Component } from "react";

// While a form is half-built, DynamicForm might crash on it (e.g. a dropdown with no options).
// This catches that, so the builder keeps working and shows a message instead of a blank page.
// React only supports catching render errors in a class component.
export default class PreviewBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="notice notice--error" role="alert">
          <strong>The preview can’t draw this form yet.</strong> {this.state.error.message}
        </div>
      );
    }
    return this.props.children;
  }
}
